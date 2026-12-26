import { expect, test } from "bun:test";
import type { ExtensionAPI, ExtensionContext, SessionEntry } from "@oh-my-pi/pi-coding-agent";
import { message, roster, stop } from "./agents";
import { decision, dispatch, learningReply, settle } from "./board";

function session() {
  let startTime = 1;
  const cancelled: string[] = [];
  const messages: string[] = [];
  const workers = [
    { id: "Other", kind: "sub", history: { rootSessionId: "other" } },
    { id: "Hidden", kind: "advisor", history: { rootSessionId: "here" } },
    { id: "Reviewer", generation: 1, kind: "sub", status: "running", history: { rootSessionId: "here" },
      session: { isStreaming: true, steer: async (text: string) => messages.push(text) } },
  ];
  const pi = { pi: { AgentRegistry: { global: () => ({ list: () => workers }) } } } as unknown as ExtensionAPI;
  const ctx = {
    agent: { id: "Main" }, sessionManager: { getSessionId: () => "here" }, isIdle: () => false,
    getAsyncJobSnapshot: () => ({ running: [
      { id: "run", agentId: "Reviewer", type: "task", startTime },
      { id: "shell", type: "bash", startTime },
    ] }),
    cancelAsyncJob: (id: string) => cancelled.push(id) > 0,
  } as unknown as ExtensionContext;
  return { ctx, pi, messages, cancelled, restart() { startTime++; } };
}

test("only session agents are shown; steering and stop target the agent and the owning job respectively", async () => {
  const { pi, ctx, cancelled, messages } = session();
  const rows = roster(pi, ctx);
  expect(rows.map(row => row.id)).toEqual(["Main", "Reviewer"]);
  await message(pi, ctx, rows[1], "Check the public route");
  expect(messages).toEqual(["Check the public route"]);
  stop(pi, ctx, rows[1]);
  expect(cancelled).toEqual(["run"]);
});

test("guidance sent to Main keeps the new report on the original card", async () => {
  const { pi, ctx } = session();
  const run = dispatch({ id: 3, stage: "Idea", priority: "High", reports: {}, request: "Keep drafts private" },
    "Proposal", () => undefined, ["learn-from-engineering-work"]);
  const branch: SessionEntry[] = [];
  pi.sendUserMessage = async content => {
    branch.push({ type: "message", message: { role: "user", content } } as SessionEntry);
  };
  await pi.sendUserMessage(run.prompt!);
  await message(pi, ctx, roster(pi, ctx)[0], "Include guests", run.card.pending);
  branch.push({ type: "message", id: "reply", message: {
    role: "assistant", stopReason: "stop", content: [{ type: "text", text: "Guests cannot access drafts.\nFACTORY: READY" }],
  } } as SessionEntry);
  const result = settle(run, learningReply(run.card, branch));
  expect(result.reports.Proposal).toBe("reply");
  expect(decision(result)).toBe("Applying");
});

test("a confirmation cannot stop a replacement job with the same name", () => {
  const { pi, ctx, restart, cancelled } = session();
  const selected = roster(pi, ctx)[1];
  restart();
  expect(() => stop(pi, ctx, selected)).toThrow("agent changed");
  expect(cancelled).toEqual([]);
});
