import type { AgentRef, ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { clean, messageText } from "./board";

export interface Agent {
  id: string;
  status: string;
  model?: string;
  activity?: string;
  started?: number;
  job?: string;
  progress?: number;
  ref?: AgentRef;
}

export function roster(pi: ExtensionAPI, ctx: ExtensionContext): Agent[] {
  const session = ctx.sessionManager.getSessionId();
  const agents = new Map<string, Agent>();
  const main = ctx.agent.id;
  agents.set(main, { id: main, status: ctx.isIdle() ? "idle" : "running", model: ctx.model?.id });
  // The SDK registry is process-wide. Agent names and parent ids alone are not ownership checks.
  for (const ref of pi.pi.AgentRegistry.global().list()) {
    const own = ref.kind === "main" && ref.id === main && ref.session?.sessionManager.getSessionId() === session;
    if (!own && !(ref.kind === "sub" && ref.history?.rootSessionId === session)) continue;
    agents.set(ref.id, {
      id: ref.id, ref, status: own ? (ctx.isIdle() ? "idle" : "running") : ref.status,
      model: ref.session?.servingModel?.selector ?? ref.session?.model?.id ?? ref.history?.resolvedModel,
      activity: ref.activity, started: ref.session?.runStartedAt,
    });
  }
  for (const job of ctx.getAsyncJobSnapshot()?.running ?? []) {
    if (job.type !== "task") continue;
    const id = job.agentId ?? job.id;
    const current = agents.get(id);
    let activity = current?.activity || job.intent || job.label;
    if (activity === id) {
      const assignment = current?.ref?.session?.messages.find(m => m.role === "user");
      if (assignment?.role === "user") {
        activity = messageText(assignment.content).replace(/^Complete assignment thoroughly:\s*/, "");
      }
    }
    agents.set(id, {
      ...current, id, job: job.id, status: "running", started: job.startTime,
      activity, progress: job.completionPercent,
    });
  }
  return [...agents.values()];
}

export function agentDetails(agent: Agent): string {
  const { ref } = agent;
  const stats = ref?.session?.getSessionStats();
  const saved = ref?.history?.metrics;
  const tokens = stats?.tokens.total ?? saved?.tokens;
  const cost = stats?.cost ?? saved?.cost;
  const lines = [
    `${agent.id}  /  ${agent.status}  /  ${agent.model ?? "model unavailable"}`,
    ref?.parentId && `Parent: ${ref.parentId}`,
    agent.activity,
    tokens !== undefined && `${tokens.toLocaleString("en-US")} tokens`,
    cost !== undefined && `Reported cost: $${cost.toFixed(4)}`,
    ref?.history?.branchName && `Branch: ${ref.history.branchName}`,
    ref?.history?.patchPath && `Patch: ${ref.history.patchPath}`,
    "\nRecent conversation",
  ].filter(Boolean);
  const messages = ref?.session?.messages ?? [];
  const conversation: string[] = [];
  for (let i = messages.length - 1; i >= 0 && conversation.length < 12; i--) {
    const message = messages[i];
    if (message.role !== "user" && message.role !== "assistant") continue;
    const text = messageText(message.content);
    if (text) conversation.unshift(`${message.role}: ${text}`);
  }
  return clean([...lines, ...conversation, "\nClose the board and use Alt+A for the full Agent Hub, focus and revival."].join("\n"));
}

export function currentAgent(pi: ExtensionAPI, ctx: ExtensionContext, selected: Agent) {
  const current = roster(pi, ctx).find(agent => agent.id === selected.id);
  if (!current || current.ref?.generation !== selected.ref?.generation || current.job !== selected.job ||
      current.started !== selected.started || current.status !== selected.status) {
    throw new Error("The agent changed while the dialog was open. Select it again.");
  }
  return current;
}

export function stop(pi: ExtensionAPI, ctx: ExtensionContext, selected: Agent) {
  const agent = currentAgent(pi, ctx, selected);
  if (agent.status !== "running") throw new Error("This agent is not running.");
  if (agent.id === ctx.agent.id) ctx.abort();
  else if (!agent.job || !ctx.cancelAsyncJob(agent.job)) throw new Error("No cancellable job in this session. Use Alt+A for foreground agents.");
}

export async function message(pi: ExtensionAPI, ctx: ExtensionContext, selected: Agent, text: string, pending?: string) {
  const agent = currentAgent(pi, ctx, selected);
  if (agent.id === ctx.agent.id) {
    if (!pending) return pi.sendUserMessage(text);
    // A steering message is a new user entry. Keep it in the same run without claiming unrelated chat.
    return pi.sendUserMessage(`${pending}\nOperator guidance for this step: ${JSON.stringify(text)}\nKeep the same scope and report format.`, {
      attribution: "agent", deliverAs: "steer",
    });
  }
  if (agent.status === "running" && agent.ref?.session?.isStreaming) return agent.ref.session.steer(text);
  // OMP owns the lifecycle of parked agents; never restart their session handles directly.
  if (!ctx.isIdle() || ctx.hasPendingMessages() || !pi.getActiveTools().includes("write")) {
    throw new Error("Use Alt+A to focus or revive this agent while the coordinator is busy or messaging is unavailable.");
  }
  await pi.sendUserMessage([
    `Relay this operator message unchanged to the existing agent ${JSON.stringify(agent.id)} using write to agent://${agent.id}.`,
    "Do not execute it yourself, spawn a replacement or expand its scope. Report any delivery failure.",
    `Message: ${JSON.stringify(text)}`,
  ].join("\n"), { attribution: "agent" });
}
