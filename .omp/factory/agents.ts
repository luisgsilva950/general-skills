import type { AgentRef, ExtensionAPI, ExtensionContext, TaskToolDetails } from "@oh-my-pi/pi-coding-agent";
import { clean, messageText } from "./board";
import { isFactoryAgent, team, verifiedReport, type Job } from "./team";
import { workerWorktree, worktreeCallId, type TaskWorktree } from "./workspace";

// OMP 19.8's task tool inherits Main's cwd and has no per-item cwd. Bind only the
// child's live session, before its first model request and again on cold revival.
export function bindWorkerWorktree(pi: ExtensionAPI) {
  let directory: string | undefined;
  pi.on("before_agent_start", async (event, ctx) => {
    if (ctx.agent.kind !== "sub" || !isFactoryAgent(ctx.agent.name)) return;
    directory = undefined;
    const session = pi.pi.AgentRegistry.global().get(ctx.agent.id)?.session;
    const init = ctx.sessionManager.getBranch().find(entry => entry.type === "session_init");
    if (!(session instanceof pi.pi.AgentSession) || session.agentKind !== "sub" ||
        session.sessionManager !== ctx.sessionManager || init?.agent !== ctx.agent.name) {
      ctx.abort();
      return;
    }
    try {
      const origin = ctx.sessionManager.getRecordedCwd() ?? ctx.cwd;
      const tree = await workerWorktree(origin, init.parentToolCallId);
      session.sessionManager.setCwdWithoutRelocation(tree.directory);
      directory = tree.directory;
      return { systemPrompt: [...event.systemPrompt, `Factory task working directory: ${tree.directory} · ${tree.branch}. Resolve all project paths here.`] };
    } catch {
      ctx.abort();
    }
  });
  pi.on("tool_call", (_event, ctx) => {
    if (ctx.agent.kind === "sub" && isFactoryAgent(ctx.agent.name) &&
        (!directory || ctx.sessionManager.getCwd() !== directory)) {
      return { block: true, reason: "Factory task worktree is not bound. Stop and report the blocker." };
    }
  });
}

// Use the owning session's enabled, permission-wrapped tool, not a raw TaskTool
// or a second Main turn. A blocking profile blocks only this card's promise.
export function nativeTask(pi: ExtensionAPI, ctx: ExtensionContext) {
  const session = pi.pi.AgentRegistry.global().get(ctx.agent.id)?.session;
  if (ctx.agent.kind !== "main" || !(session instanceof pi.pi.AgentSession) ||
      session.sessionManager.getSessionId() !== ctx.sessionManager.getSessionId() || !session.hasBuiltInTool("task")) {
    throw new Error("Factory needs the local Main session and OMP's native task tool.");
  }
  const tool = session.getToolForEvalBridge("task");
  if (!tool) throw new Error("The native task tool is unavailable in this session.");
  return async (job: Job, controller: AbortController, tree: TaskWorktree) => {
    job.callId = worktreeCallId(tree, job.callId);
    const input = { agent: `factory-${job.role}`, name: job.name, task: job.task, solutionSpace: team[job.role].duty };
    const result = await tool.execute(job.callId, input, controller.signal, update => {
      const details: TaskToolDetails | undefined = update.details;
      const worker = details?.progress?.[0];
      if (worker?.assignment === job.task) job.workerId = worker.id;
    }, {
      sessionManager: session.sessionManager, modelRegistry: ctx.modelRegistry, model: ctx.model, settings: session.settings,
      hasUI: ctx.hasUI, ui: ctx.ui, isIdle: ctx.isIdle, hasQueuedMessages: ctx.hasPendingMessages,
      abort: () => controller.abort(),
    });
    const report = verifiedReport(job, result);
    if (report) {
      const worker = pi.pi.AgentRegistry.global().get(report.id);
      if (worker?.session && worker.session.sessionManager.getCwd() !== tree.directory) {
        throw new Error("Worker did not use the assigned worktree.");
      }
    }
    return report;
  };
}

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
