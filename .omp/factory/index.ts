import { realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { message, roster, stop } from "./agents";
import { assertWorkspace, locationLabel, workspace } from "./workspace";
import {
  approvalTarget, clean, controls, decision, dispatch, entryType, interrupted, messageText, modelEntryType, nextStep, priorities, staffingChoices,
  record, restore, revise, settle, type Board, type Card, type Run, type Step,
} from "./board";
import { openPanel, type Navigation } from "./panel";
import { claim, route, roles, team } from "./team";
import { availableModels as models, history, openDashboard, serveDashboard, snapshot, type Command } from "./web";

async function chooseStaff(ctx: ExtensionContext, card: Card) {
  const choices = staffingChoices;
  const labels = ["Technical EM decides", ...choices.map(choice => choice.join(" + "))];
  const selected = await ctx.ui.select(`Implementation team for #${card.id}`, labels);
  if (!selected) return;
  const staffing = choices[labels.indexOf(selected) - 1];
  if (card.stage === "Architecture") return { ...revise(card, card.feedback), staffing };
  return { ...card, staffing };
}

async function pickIssue(pi: ExtensionAPI, ctx: ExtensionContext) {
  const result = await pi.exec("gh", ["issue", "list", "--state", "open", "--limit", "50", "--json", "number,title,url"], {
    cwd: ctx.cwd, timeout: 15_000,
  });
  if (result.code !== 0) throw new Error("Could not list issues. Check gh auth status and the current repository.");
  const issues: { number: number; title: string; url: string }[] = JSON.parse(result.stdout);
  if (!issues.length) throw new Error("No open issues in this repository.");
  const labels = issues.map(issue => `#${issue.number}  ${clean(issue.title).replaceAll("\n", " ")}`);
  const selected = await ctx.ui.select("Open GitHub issues · most recent 50", labels);
  if (selected) return issues[labels.indexOf(selected)];
}

export default function factory(pi: ExtensionAPI) {
  let board: Board | undefined;
  let web: { url: string; stop(): void } | undefined;
  let panel: symbol | undefined;
  let running: (Run & { corrections?: number; stopped?: boolean }) | undefined;
  function reset() {
    web?.stop();
    web = undefined;
    board = undefined;
    running = undefined;
    panel = undefined;
  }
  pi.on("session_start", reset);
  pi.on("session_switch", reset);
  pi.on("session_branch", reset);
  pi.on("session_tree", reset);
  pi.on("session_clear", reset);
  pi.on("session_shutdown", reset);

  function save(view: Board, card: Card) {
    if (board !== view) throw new Error("The session changed. Reopen /factory.");
    pi.appendEntry(entryType, card);
    record(view, card);
  }

  async function start(ctx: ExtensionContext, view: Board, candidate: Card, step: Step, corrections?: number) {
    const previous = view.cards.get(candidate.id);
    const startedIn = await workspace(ctx.cwd);
    if (view !== board || previous !== view.cards.get(candidate.id) || startedIn.directory !== ctx.cwd) {
      throw new Error("The card or workspace changed. Reopen the task.");
    }
    const sessionId = ctx.sessionManager.getSessionId();
    if (candidate.sessionId && candidate.sessionId !== sessionId) throw new Error("Open the task in its original OMP session.");
    assertWorkspace(candidate.createdIn ?? candidate.startedIn, startedIn);
    if (running || !ctx.isIdle() || ctx.hasPendingMessages()) throw new Error("Main is busy. Wait for it to finish.");
    if (!ctx.model) throw new Error("Select a model with /model before running work.");
    const modes = ctx.sessionModes?.getState();
    if (modes && [modes.loop, modes.goal, modes.vibe, modes.plan].some(mode => mode.status === "active")) {
      throw new Error("Finish the active session mode before running Factory work.");
    }
    const source = candidate.source ? view.cards.get(candidate.source) : undefined;
    const run = dispatch(candidate, step, id => ctx.sessionManager.getEntry(id), ctx.skills.map(s => s.name), source);
    if (run.job) {
      if (!pi.getActiveTools().includes("task")) throw new Error("Factory needs OMP's native task tool.");
      const model = view.models[run.job.role];
      if (model && !models(ctx).includes(model)) throw new Error(`${model} unavailable. Choose another model in Team.`);
      run.job.model = model;
    }
    run.card.sessionId = sessionId;
    run.card.startedIn = startedIn;
    save(view, run.card);
    const active = running = { ...run, corrections };
    // Keep the board interactive while OMP owns execution, approvals and cancellation.
    void pi.sendUserMessage(run.prompt, { attribution: "agent" }).catch(() => {
      if (running !== active || board !== view) return;
      running = undefined;
      save(view, interrupted(run.card, "Dispatch failed. Inspect the conversation before retrying."));
      ctx.ui.notify(`Factory #${candidate.id}: dispatch failed.`, "error");
    });
  }

  pi.on("tool_call", (event, ctx) => {
    if (ctx.agent.kind !== "main" || !running?.job) return;
    if (event.toolName !== "task" || event.parentToolCallId || running.stopped) {
      return { block: true, reason: "Main may only dispatch the assigned Factory task. No other tools." };
    }
    return claim(running.job, event.toolCallId, event.input);
  });
  pi.on("before_subagent_spawn", (event, ctx) => {
    if (ctx.agent.kind === "main" && running?.job) return route(running.job, event);
  });
  pi.on("agent_end", (event, ctx) => {
    if (!running || !board || ctx.agent.kind !== "main" || event.willContinue || event.awaitingAsyncWork) return;
    const view = board;
    const { corrections, stopped } = running;
    const card = stopped ? interrupted(running.card, "Stopped. Inspect the workspace before retrying.") :
      settle(running, ctx.sessionManager.getBranch());
    save(view, card);
    running = undefined;
    const step = nextStep(card);
    const rework = card.stage === "Changes requested";
    if (corrections !== undefined && step && !card.problem && (!rework || corrections > 0)) {
      // Leave the agent_end callback before starting a fresh Main turn. A user
      // message, card edit or branch switch in between cancels the continuation.
      ctx.setTimeout(async () => {
        if (board !== view || view.cards.get(card.id) !== card || running) return;
        try {
          await start(ctx, view, card, step, rework ? corrections - 1 : corrections);
        } catch (error) {
          ctx.ui.notify(error instanceof Error ? clean(error.message) : "Team paused. Reopen /factory.", "warning");
        }
      }, 0);
      return;
    }
    ctx.ui.notify(`Factory #${card.id} · ${card.stage}: ${card.problem ?? "report ready in /factory"}`, card.problem ? "warning" : "info");
  });
  pi.on("tool_result", (event, ctx) => {
    if (board && ctx.agent.kind === "main" && event.isError) {
      board.failures.set(event.toolName, (board.failures.get(event.toolName) ?? 0) + 1);
    }
  });

  async function show(ctx: ExtensionContext) {
    if (ctx.mode !== "tui" || !ctx.hasUI || ctx.agent.kind !== "main") {
      ctx.ui.notify("Open /factory in the main OMP terminal session.", "warning");
      return;
    }
    if (panel) return;
    const view = board ??= restore(ctx.sessionManager.getBranch());
    const token = panel = Symbol();
    const nav: Navigation = { tab: "Overview" };
    const ui = ctx.ui;
    try {
      while (panel === token) {
        const action = await openPanel(pi, ctx, view, nav);
        if (!action || panel !== token) return;
        const { key, row } = action;
        const card = row?.card;
        try {
          if (key === "c" && row?.role) {
            const role = row.role;
            const options = ["OMP routing", ...models(ctx)];
            const choice = await ui.select(`${team[role].title} · model for future assignments`, options);
            if (choice && panel === token && options.includes(choice)) {
              const model = choice === options[0] ? undefined : choice;
              pi.appendEntry(modelEntryType, { role, model });
              view.models[role] = model;
              view.revision++;
              nav.notice = `${team[role].title} → ${choice}`;
              if (ctx.sessionManager.getSessionFile()) await ctx.sessionManager.ensureOnDisk();
            }
          } else if (key === "n" || key === "i" || key === "l") {
            const learning = key === "l" || nav.tab === "Learning";
            const issue = key === "i" ? await pickIssue(pi, ctx) : undefined;
            if (key === "i" && !issue) continue;
            const duplicate = issue && [...view.cards.values()].find(c => c.issue === issue.url);
            if (duplicate) {
              nav.tab = "Tasks";
              nav.selected = `card:${duplicate.id}`;
              nav.notice = `Already tracked as #${duplicate.id}.`;
              continue;
            }
            const title = learning ? "What happened and what should improve?" : issue ? `Scope for issue #${issue.number} · in your words` : "New task · describe the desired outcome";
            const createdIn = await workspace(ctx.cwd);
            const request = clean(await ui.input(`${title} · ${clean(locationLabel(createdIn))}`) ?? "");
            if (!request) continue;
            const id = view.cards.size + 1;
            save(view, {
              id, request, createdIn, sessionId: ctx.sessionManager.getSessionId(), priority: "Normal", issue: issue?.url, skill: row?.skill?.name,
              source: key === "l" ? card?.id : undefined, stage: learning ? "Idea" : "Backlog", reports: {},
            });
            nav.tab = learning ? "Learning" : "Tasks";
            nav.selected = `card:${id}`;
            if (ctx.sessionManager.getSessionFile()) await ctx.sessionManager.ensureOnDisk();
          } else if (key === "d") {
            const result = await ctx.annotations.open({ source: { kind: "uncommitted" }, deliver: "none" });
            if (result?.text && panel === token) {
              ui.pasteToEditor(result.text);
              return;
            }
          } else if (key === "x" && card?.pending && running?.card === card) {
            if (await ui.confirm(`Stop #${card.id}?`, "Interrupt Main and the current assignment. Existing edits are kept.") &&
                panel === token && running?.card === card) {
              running.stopped = true;
              ctx.abort();
            }
          } else if (key === "x" && row?.agent) {
            const active = running;
            if (await ui.confirm("Stop running work?", clean(row.agent.id)) && panel === token && active === running) {
              if (active && row.agent.id === ctx.agent.id) active.stopped = true;
              stop(pi, ctx, row.agent);
            }
          } else if (key === "m" && row?.agent) {
            const text = (await ui.input(`Message ${clean(row.agent.id)}`))?.trim();
            if (!text || panel !== token) continue;
            panel = undefined;
            await message(pi, ctx, row.agent, text, running?.card.pending);
            return;
          } else if (card && !card.pending && view.cards.get(card.id) === card) {
            if (key === "w") {
              const staffed = await chooseStaff(ctx, card);
              if (staffed) save(view, staffed);
            } else if (key === "p") {
              const value = await ui.select("Task priority", [...priorities]);
              const priority = priorities.find(p => p === value);
              if (priority) save(view, { ...card, priority });
            } else if (key === "s") {
              const skill = await ui.select("Additional skill", ["Automatic", ...ctx.skills.map(s => s.name)]);
              if (skill) save(view, { ...card, skill: skill === "Automatic" ? undefined : skill });
            } else if (key === "f") {
              const feedback = clean(await ui.input(`Request changes for #${card.id}`) ?? "");
              if (feedback) save(view, revise(card, feedback));
            } else if (key === "r" || key === "g" || key === "a") {
              const approval = decision(card);
              let step = nextStep(card);
              let candidate = card;
              if (key === "a") {
                if (!approval) continue;
                approvalTarget(card, id => ctx.sessionManager.getEntry(id));
                if (approval !== "Applying") {
                  if (await ui.confirm(`Approve #${card.id} → ${approval}?`, "Confirm you inspected the report and its evidence. This only updates the board.")) {
                    save(view, { ...card, stage: approval });
                  }
                  continue;
                }
                step = "Applying";
              }
              if (!step) continue;
              if (step === "Applying") {
                const path = (await ui.input("Existing skill file or directory inside this workspace"))?.trim();
                if (!path) continue;
                const target = relative(await realpath(ctx.cwd), await realpath(resolve(ctx.cwd, path)));
                if (!target || target === ".." || target.startsWith(`..${sep}`) || isAbsolute(target)) throw new Error("Choose a specific target inside this workspace.");
                if (!await ui.confirm("Approve and apply this proposal?", `Allow local edits to ${clean(target)} and the required evaluation.`)) continue;
                candidate = { ...card, target };
              }
              if (panel !== token) return;
              await start(ctx, view, candidate, step, key === "g" ? 1 : undefined);
            }
          }
        } catch (error) {
          const reason = error instanceof Error ? clean(error.message) : "Factory action failed.";
          if (panel === token) nav.notice = reason;
          else if (view === board) ui.notify(reason, "error");
        }
      }
    } finally {
      if (panel === token) panel = undefined;
    }
  }

  async function submit(ctx: ExtensionContext, view: Board, cmd: Command) {
    const sessionId = ctx.sessionManager.getSessionId();
    if (cmd.sessionId !== sessionId) throw new Error("Wrong OMP session. Reconnect this workspace.");
    if (view !== board || cmd.revision !== view.revision || (panel && cmd.action !== "guide")) throw new Error("Board changed or terminal panel open. Close it and refresh.");
    const value = clean(cmd.value);
    const card = view.cards.get(cmd.id ?? 0);
    if (cmd.action === "model") {
      const role = roles.find(r => r === cmd.role);
      if (!role || (value && !models(ctx).includes(value))) throw new Error("Choose an available model.");
      const model = value || undefined;
      pi.appendEntry(modelEntryType, { role, model });
      view.models[role] = model;
      view.revision++;
    } else if (cmd.action === "new" || cmd.action === "learn") {
      if (!value || (cmd.action === "learn" && (!card || !controls(card).task))) throw new Error("Enter the requested outcome.");
      const createdIn = await workspace(ctx.cwd);
      if (cmd.revision !== view.revision || panel) throw new Error("Board changed. Reopen the form.");
      if (cmd.directory !== createdIn.directory || cmd.branch !== createdIn.branch) throw new Error("Checkout changed. Review the current workspace.");
      save(view, { id: view.cards.size + 1, sessionId, createdIn, stage: cmd.action === "new" ? "Backlog" : "Idea",
        source: cmd.action === "learn" ? card?.id : undefined, request: value, priority: "Normal", reports: {} });
    } else {
      if (!card) throw new Error("Unknown card.");
      const allowed = controls(card);
      if (card.sessionId && card.sessionId !== sessionId) throw new Error("This card belongs to another session.");
      if (cmd.action === "guide" && card.pending && running?.card === card && !running.stopped && value) {
        const marker = card.pending;
        const agents = roster(pi, ctx);
        const worker = running.job ? agents.find(agent => agent.ref?.kind === "sub" && agent.status === "running" &&
          agent.ref.session?.isStreaming && agent.ref.session.messages.some(m => m.role === "user" && messageText(m.content).includes(marker))) :
          agents.find(agent => agent.id === ctx.agent.id);
        if (!worker) throw new Error("Worker is not streaming yet or has finished. No guidance sent.");
        await message(pi, ctx, worker, value, marker);
      } else if (cmd.action === "stop" && running?.card === card) {
        running.stopped = true;
        ctx.abort();
      } else if (cmd.action === "approve" && value === allowed.approval && (value === "Ready" || value === "Done")) {
        approvalTarget(card, id => ctx.sessionManager.getEntry(id));
        save(view, { ...card, stage: value });
      } else if ((cmd.action === "run" || cmd.action === "step") && allowed.step && allowed.step !== "Applying") {
        await start(ctx, view, card, allowed.step, cmd.action === "run" ? 1 : undefined);
      } else if (cmd.action === "revise" && allowed.revise && value) save(view, revise(card, value));
      else if (cmd.action === "priority" && allowed.priority && priorities.some(p => p === value)) {
        save(view, { ...card, priority: value as Card["priority"] });
      } else if (cmd.action === "skill" && allowed.skill && (!value || ctx.skills.some(s => s.name === value))) {
        save(view, { ...card, skill: value || undefined });
      } else if (cmd.action === "staff" && allowed.staff) {
        const staffing = staffingChoices.find(choice => choice.join(",") === value);
        if (value && !staffing) throw new Error("Invalid team.");
        save(view, { ...(card.stage === "Architecture" ? revise(card, card.feedback) : card), staffing });
      } else throw new Error("Action unavailable for this stage.");
    }
    if (ctx.sessionManager.getSessionFile()) await ctx.sessionManager.ensureOnDisk();
  }

  pi.registerCommand("factory-web", {
    description: "Open the local Factory dashboard in your browser",
    handler: async (args, ctx) => {
      if (ctx.agent.kind !== "main" || ctx.mode !== "tui") return ctx.ui.notify("Use the main OMP terminal.", "warning");
      if (args.trim() === "stop") {
        web?.stop();
        web = undefined;
        return ctx.ui.notify("Factory dashboard stopped.", "info");
      }
      const view = board ??= restore(ctx.sessionManager.getBranch());
      web ??= serveDashboard({
        state: since => snapshot(pi, ctx, view, since),
        history: id => history(ctx, view, id),
        apply: cmd => submit(ctx, view, cmd),
      });
      await openDashboard(pi, ctx, web.url, args.trim() === "--no-open");
    },
  });

  const description = "Manage the Factory team, delivery board, reviews and lessons";
  pi.registerCommand("factory", { description, handler: async (_args, ctx) => show(ctx) });
  pi.registerShortcut("ctrl+alt+f", { description, handler: show });
}
