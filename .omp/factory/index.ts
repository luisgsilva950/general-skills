import { realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type { ExtensionAPI, ExtensionContext, SessionEntry } from "@oh-my-pi/pi-coding-agent";
import { bindWorkerWorktree, currentAgent, message, nativeTask, roster, stop, type Agent } from "./agents";
import { assertWorkspace, assertWorktree, locationLabel, provisionWorktree, reserveWorktree, workspace, worktreeDiff, type Workspace } from "./workspace";
import {
  approvalTarget, assertCurrentCard, clean, controls, decision, dispatch, entryType, interrupted, learningReply, messageText, modelEntryType, nextStep, priorities,
  record, restore, revise, setDisabledRoles, setMarketing, setStaffing, settle, staffingOptions, teamSummary, type Board, type Card, type Run, type Step,
} from "./board";
import { openPanel, type Navigation } from "./panel";
import { isFactoryAgent, optionalRoles, reportEntryType, route, roles, team } from "./team";
import { availableModels as models, history, openDashboard, serveDashboard, snapshot, type Command } from "./web";

async function chooseStaff(ctx: ExtensionContext, card: Card) {
  const choices = staffingOptions(card);
  const labels = ["Technical EM decides", ...choices.map(choice => choice.join(" + "))];
  const selected = await ctx.ui.select(`Implementation team for #${card.id}`, labels);
  if (selected) return setStaffing(card, choices[labels.indexOf(selected) - 1]?.join(",") ?? "");
}

async function chooseAgents(ctx: ExtensionContext, card: Card) {
  const disabled = new Set(card.disabledRoles);
  const title = `Available to EM for #${card.id} · Enter toggles · Esc discards`;
  let prompt = title;
  for (;;) {
    const labels = optionalRoles.map(role => `${disabled.has(role) ? "[off]" : "[on] "} ${team[role].title}`);
    const selected = await ctx.ui.select(prompt, [...labels, "Save agents"]);
    if (!selected) return;
    if (selected === "Save agents") {
      try {
        const updated = setDisabledRoles(card, [...disabled]);
        return updated.disabledRoles?.join() === card.disabledRoles?.join() ? undefined : updated;
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        prompt = `#${card.id} · ${error.message} · Esc discards`;
        continue;
      }
    }
    const role = optionalRoles[labels.indexOf(selected)];
    if (disabled.has(role)) disabled.delete(role);
    else disabled.add(role);
    prompt = title;
  }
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

function assertDispatchMode(ctx: ExtensionContext) {
  const modes = ctx.sessionModes?.getState();
  if (modes && [modes.loop, modes.goal, modes.vibe, modes.plan].some(mode => mode.status === "active")) {
    throw new Error("Finish the active session mode before running Factory work.");
  }
}

type Active = Run & { controller: AbortController; corrections?: number };

function ownsWorker(active: Active, agent: Agent) {
  if (!active.job || !active.card.pending || agent.ref?.kind !== "sub") return false;
  if (active.job.workerId) return agent.id === active.job.workerId;
  const marker = active.card.pending;
  return agent.ref.session?.messages.some(m => m.role === "user" && messageText(m.content).includes(marker));
}

export default function factory(pi: ExtensionAPI) {
  bindWorkerWorktree(pi);
  let board: Board | undefined;
  let web: { url: string; stop(): void } | undefined;
  let panel: symbol | undefined;
  const running = new Map<number, Active>();

  function learning() {
    for (const active of running.values()) if (!active.job) return active;
  }

  function currentBoard(ctx: ExtensionContext) {
    return board ??= restore(ctx.sessionManager.getBranch(), ctx.sessionManager.getSessionId());
  }
  function reset() {
    web?.stop();
    web = undefined;
    board = undefined;
    for (const active of running.values()) active.controller.abort();
    running.clear();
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

  async function persistWorktree(ctx: ExtensionContext, view: Board, active: Active, worktree: NonNullable<Card["worktree"]>) {
    active.card = { ...active.card, worktree };
    save(view, active.card);
    // Materialize even a new session, then drain queued appends to an existing one.
    await ctx.sessionManager.ensureOnDisk();
    if (ctx.sessionManager instanceof pi.pi.SessionManager) await ctx.sessionManager.flush();
  }

  function prepare(ctx: ExtensionContext, view: Board, candidate: Card, step: Step) {
    assertDispatchMode(ctx);
    const source = candidate.source ? view.cards.get(candidate.source) : undefined;
    if (candidate.source) {
      if (!source || source.pending) throw new Error("The original task is unavailable or still running.");
      assertCurrentCard(view, source, ctx.sessionManager.getSessionId());
    }
    const run = dispatch(candidate, step, id => ctx.sessionManager.getEntry(id), ctx.skills.map(s => s.name), source);
    if (run.job) {
      if (!pi.getActiveTools().includes("task")) throw new Error("Factory needs OMP's native task tool.");
      const model = view.models[run.job.role];
      if (model && !models(ctx).includes(model)) throw new Error(`${model} unavailable. Choose another model in Team.`);
      run.job.model = model;
    }
    return run;
  }

  function isCurrent(ctx: ExtensionContext, view: Board, active: Active) {
    const { card } = active;
    return board === view && running.get(card.id) === active && view.cards.get(card.id) === card &&
      ctx.sessionManager.getSessionId() === card.sessionId;
  }

  function finish(ctx: ExtensionContext, view: Board, active: Active, report?: SessionEntry, failure?: string) {
    if (!isCurrent(ctx, view, active)) return;
    const { controller, corrections } = active;
    const reason = controller.signal.aborted ? "Stopped. Inspect the workspace before retrying." : failure;
    let card = reason ? interrupted(active.card, reason) : settle(active, report);
    const rework = card.stage === "Changes requested";
    if (rework && corrections === 0) card = interrupted(card, "Further changes requested. Inspect the findings before retrying.");
    save(view, card);
    running.delete(card.id);
    const step = nextStep(card);
    if (corrections !== undefined && step && !card.problem) {
      // Do not reuse a slot if the operator edited, stopped or restarted this card.
      ctx.setTimeout(async () => {
        if (board !== view || view.cards.get(card.id) !== card) return;
        try {
          await start(ctx, view, card, step, rework ? corrections - 1 : corrections);
        } catch (error) {
          if (board !== view || view.cards.get(card.id) !== card) return;
          const problem = error instanceof Error ? clean(error.message) : "Team paused. Reopen /factory.";
          save(view, interrupted({ ...card, stage: step }, problem));
          ctx.ui.notify(`Factory #${card.id}: ${problem}`, "warning");
        }
      }, 0);
      return;
    }
    ctx.ui.notify(`Factory #${card.id} · ${card.stage}: ${card.problem ?? "report ready in /factory"}`, card.problem ? "warning" : "info");
  }

  async function start(ctx: ExtensionContext, view: Board, candidate: Card, step: Step, corrections?: number, place?: Workspace) {
    const previous = view.cards.get(candidate.id);
    const modelRevision = view.modelRevision;
    const startedIn = place ?? await workspace(ctx.cwd);
    if (view !== board || !previous || previous !== view.cards.get(candidate.id) ||
        modelRevision !== view.modelRevision || startedIn.directory !== ctx.sessionManager.getCwd()) {
      throw new Error("The card, model or workspace changed. Reopen the task.");
    }
    const sessionId = ctx.sessionManager.getSessionId();
    assertCurrentCard(view, previous, sessionId);
    assertWorkspace(candidate.createdIn ?? candidate.startedIn, startedIn);
    if (previous.pending || running.has(candidate.id)) throw new Error("This card is already running.");
    if (!ctx.model) throw new Error("Select a model with /model before running work.");
    const run = prepare(ctx, view, candidate, step);
    const execute = run.job && nativeTask(pi, ctx);
    if (!run.job && (learning() || !ctx.isIdle() || ctx.hasPendingMessages())) {
      throw new Error("Learning uses Main. Wait for the current conversation to finish.");
    }
    run.card.sessionId = sessionId;
    run.card.startedIn = startedIn;
    const active: Active = { ...run, corrections, controller: new AbortController() };
    save(view, run.card);
    running.set(candidate.id, active);
    const failed = () => finish(ctx, view, active, undefined, "Dispatch failed or was denied. Inspect OMP before retrying.");
    if (run.job && execute) {
      const job = run.job;
      const launch = async () => {
        // The pending snapshot claims the card before Git can yield to a duplicate start.
        const current = () => isCurrent(ctx, view, active) && !active.controller.signal.aborted;
        let worktree = active.card.worktree;
        if (!worktree) {
          worktree = await reserveWorktree(startedIn, active.card.id);
          if (!current()) return;
          await persistWorktree(ctx, view, active, worktree);
        }
        if (worktree.provisioning) {
          if (!current()) return;
          worktree = await provisionWorktree(startedIn, active.card.id, worktree);
          if (!isCurrent(ctx, view, active)) return;
          await persistWorktree(ctx, view, active, worktree);
        } else await assertWorktree(startedIn.directory, active.card.id, worktree);
        if (!current()) return;
        return execute(job, active.controller, worktree);
      };
      void launch().then(report => {
        if (!isCurrent(ctx, view, active)) return;
        if (!report || active.controller.signal.aborted) return finish(ctx, view, active);
        pi.appendEntry(reportEntryType, report);
        finish(ctx, view, active, ctx.sessionManager.getLeafEntry());
      }).catch(error => {
        if (job.spawned || !(error instanceof Error)) return failed();
        finish(ctx, view, active, undefined, clean(error.message));
      });
    } else if (!run.job) {
      void pi.sendUserMessage(run.prompt, { attribution: "agent" }).catch(failed);
    }
  }

  async function approve(ctx: ExtensionContext, view: Board, card: Card, stage: "Architecture" | "Done" | "Adopted") {
    assertCurrentCard(view, card, ctx.sessionManager.getSessionId());
    if (stage === "Done" && card.worktree) {
      const origin = await workspace(ctx.cwd);
      assertWorkspace(card.createdIn ?? card.startedIn, origin);
      await assertWorktree(origin.directory, card.id, card.worktree);
      if (origin.directory !== ctx.sessionManager.getCwd()) throw new Error("Workspace changed. Reopen the task.");
      assertCurrentCard(view, card, ctx.sessionManager.getSessionId());
    }
    if (approvalTarget(card, id => ctx.sessionManager.getEntry(id)) !== stage) throw new Error("Approval changed. Reopen the task.");
    const approved = { ...card, stage };
    // Persist only the running assignment, never an idle approval between the two actions.
    if (stage === "Architecture") return start(ctx, view, approved, stage, 1);
    save(view, approved);
  }

  function stopCard(ctx: ExtensionContext, active: Active) {
    if (running.get(active.card.id) !== active) throw new Error("This assignment has ended.");
    active.controller.abort();
    if (!active.job) ctx.abort();
  }

  const z = pi.zod;
  pi.registerTool({
    name: "factory_card", label: "Factory card", approval: "write", loadMode: "essential",
    description: "Use the Software Factory in this session. Give request to create a card or id to inspect or continue one. Use action open for backlog/status only, run to launch its independent team until a decision or blocker, or step for one assignment. Other cards can run concurrently. Only on explicit request set disabledRoles or marketing on creation. The EM selects specialists. Factory dispatches the native agents; never call them separately or approve work.",
    parameters: z.object({
      request: z.string().max(6000).optional(), id: z.number().int().positive().optional(),
      action: z.enum(["open", "run", "step"]).optional(),
      disabledRoles: z.array(z.enum(optionalRoles)).optional(),
      marketing: z.enum(["include", "skip"]).optional(),
    }),
    async execute(_id, params, signal, _update, ctx) {
      if (ctx.agent.kind !== "main") throw new Error("Use Factory from Main.");
      const request = clean(params.request ?? "");
      if (params.id ? params.request !== undefined || params.disabledRoles !== undefined || params.marketing !== undefined : !request) {
        throw new Error("Provide either an existing card id or a new request with optional disabledRoles and marketing.");
      }
      const view = currentBoard(ctx);
      const sessionId = ctx.sessionManager.getSessionId();
      const existing = params.id && view.cards.get(params.id);
      const place = await workspace(ctx.cwd);
      if (signal?.aborted || view !== board || sessionId !== ctx.sessionManager.getSessionId() || place.directory !== ctx.sessionManager.getCwd()) {
        throw new Error("The session or workspace changed. Reopen the card.");
      }
      let card: Card;
      if (params.id) {
        if (!existing || !controls(existing).task) throw new Error("Unknown Factory task.");
        assertCurrentCard(view, existing, sessionId);
        assertWorkspace(existing.createdIn ?? existing.startedIn, place);
        card = existing;
      } else {
        card = setDisabledRoles({ id: view.nextId, sessionId, request, createdIn: place, stage: "Backlog",
          priority: "Normal", reports: {} }, params.disabledRoles ?? []);
        if (params.marketing) card = setMarketing(card, params.marketing);
        save(view, card);
      }
      const step = card.problem ? undefined : nextStep(card);
      if (step && (params.action === "run" || params.action === "step")) {
        try {
          await start(ctx, view, card, step, params.action === "run" ? 1 : undefined, place);
          card = view.cards.get(card.id)!;
        } catch (error) {
          if (!(error instanceof Error)) throw error;
          throw new Error(`Factory #${card.id} not started: ${error.message}`);
        }
      }
      const approval = decision(card);
      let text = `Factory #${card.id} · ${card.stage}. ${teamSummary(card)}.`;
      if (card.worktree) text += ` Worktree: ${card.worktree.directory} · ${card.worktree.branch}.`;
      if (card.pending) text += " Team running independently. Do not dispatch another worker. Track progress in /factory or /factory-web.";
      else if (card.problem) text += ` Paused: ${card.problem} Inspect the card and retry explicitly in /factory or /factory-web.`;
      else if (approval) text += ` Stop for operator approval in /factory or /factory-web: ${approval}.`;
      else if (step) text += ` Next: ${step}. To launch when requested, call factory_card with id ${card.id} and action run.`;
      return { content: [{ type: "text", text }], details: { id: card.id, stage: card.stage, running: !!card.pending, step: nextStep(card), approval, worktree: card.worktree } };
    },
  });

  pi.on("before_subagent_spawn", async (event, ctx) => {
    const active = event.parentToolCallId && ctx.agent.kind === "main" ?
      [...running.values()].find(item => item.job?.callId === event.parentToolCallId) : undefined;
    if (!active && !isFactoryAgent(event.agent)) return;
    const view = board;
    if (!view || !active?.job) return { block: true, reason: "Start Factory workers through their card in Main." };
    try {
      // An approval dialog can outlive the checkout, session or assignment.
      if (!active.card.worktree) throw new Error("Factory worktree not prepared.");
      await assertWorktree(ctx.cwd, active.card.id, active.card.worktree);
      const place = await workspace(ctx.cwd);
      if (!isCurrent(ctx, view, active) || active.controller.signal.aborted || place.directory !== ctx.sessionManager.getCwd()) {
        return { block: true, reason: "This Factory assignment is no longer active." };
      }
      assertDispatchMode(ctx);
      assertWorkspace(active.card.startedIn, place);
      return route(active.job, event);
    } catch (error) {
      return { block: true, reason: error instanceof Error ? clean(error.message) : "Factory dispatch paused." };
    }
  });

  pi.on("agent_end", (event, ctx) => {
    if (!board || ctx.agent.kind !== "main" || event.willContinue || event.awaitingAsyncWork) return;
    const active = learning();
    if (active) finish(ctx, board, active, learningReply(active.card, ctx.sessionManager.getBranch()));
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
    const view = currentBoard(ctx);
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
              view.modelRevision = ++view.revision;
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
            if (panel !== token) return;
            assertWorkspace(createdIn, await workspace(ctx.sessionManager.getCwd()));
            const id = view.nextId;
            save(view, {
              id, request, createdIn, sessionId: ctx.sessionManager.getSessionId(), priority: "Normal", issue: issue?.url, skill: row?.skill?.name,
              source: key === "l" ? card?.id : undefined, stage: learning ? "Idea" : "Backlog", reports: {},
            });
            nav.tab = learning ? "Learning" : "Tasks";
            nav.selected = `card:${id}`;
            if (ctx.sessionManager.getSessionFile()) await ctx.sessionManager.ensureOnDisk();
          } else if (key === "d") {
            if (card) assertCurrentCard(view, card, ctx.sessionManager.getSessionId());
            const source = card?.worktree ? await worktreeDiff(ctx.cwd, card.id, card.worktree) : { kind: "uncommitted" } as const;
            if (panel !== token) return;
            const result = await ctx.annotations.open({ source, deliver: "none" });
            if (result?.text && panel === token) {
              ui.pasteToEditor(result.text);
              return;
            }
          } else if (key === "x" && card?.pending) {
            const active = running.get(card.id);
            if (active?.card === card && await ui.confirm(`Stop #${card.id}?`, "Interrupt only this assignment. Existing edits are kept.") &&
                panel === token) stopCard(ctx, active);
          } else if (key === "x" && row?.agent) {
            if (await ui.confirm("Stop running work?", clean(row.agent.id)) && panel === token) {
              const agent = currentAgent(pi, ctx, row.agent);
              const active = agent.id === ctx.agent.id ? learning() : [...running.values()].find(item => ownsWorker(item, agent));
              if (active) stopCard(ctx, active);
              else stop(pi, ctx, agent);
            }
          } else if (key === "m" && row?.agent) {
            const text = (await ui.input(`Message ${clean(row.agent.id)}`))?.trim();
            if (!text || panel !== token) continue;
            panel = undefined;
            await message(pi, ctx, row.agent, text, learning()?.card.pending);
            return;
          } else if (card && !card.pending && view.cards.get(card.id) === card) {
            const saveEdit = (updated: Card) => {
              if (panel !== token) throw new Error("The session changed. Reopen /factory.");
              assertCurrentCard(view, card, ctx.sessionManager.getSessionId());
              save(view, updated);
            };
            if (key === "e") {
              const updated = await chooseAgents(ctx, card);
              if (updated) {
                saveEdit(updated);
                nav.notice = updated.disabledRoles ? `#${card.id} disabled: ${updated.disabledRoles.join(", ")}` : `#${card.id} · All optional agents available to the EM`;
                if (ctx.sessionManager.getSessionFile()) await ctx.sessionManager.ensureOnDisk();
              }
            } else if (key === "m") {
              const choices: Record<string, string> = { "Technical EM decides": "", "Include Marketing": "include", "Skip Marketing": "skip" };
              const selected = await ui.select(`Marketing for #${card.id} · ${teamSummary(card)}`, Object.keys(choices));
              if (selected) saveEdit(setMarketing(card, choices[selected]));
            } else if (key === "w") {
              const staffed = await chooseStaff(ctx, card);
              if (staffed) saveEdit(staffed);
            } else if (key === "p") {
              const value = await ui.select("Task priority", [...priorities]);
              const priority = priorities.find(p => p === value);
              if (priority) saveEdit({ ...card, priority });
            } else if (key === "s") {
              const skill = await ui.select("Additional skill", ["Automatic", ...ctx.skills.map(s => s.name)]);
              if (skill) saveEdit({ ...card, skill: skill === "Automatic" ? undefined : skill });
            } else if (key === "f") {
              const feedback = clean(await ui.input(`Request changes for #${card.id}`) ?? "");
              if (feedback) saveEdit(revise(card, feedback));
            } else if (key === "r" || key === "g" || key === "a") {
              const approval = decision(card);
              let step = nextStep(card);
              let candidate = card;
              if (key === "a") {
                if (!approval) continue;
                if (approval !== "Applying") {
                  const run = approval === "Architecture";
                  const title = run ? `Approve plan and run team for #${card.id}?` : `Approve #${card.id} → ${approval}?`;
                  const detail = run ? "Review the evidence first. The team will start with Architecture and run until a decision or blocker."
                    : "Confirm you inspected the report and its evidence. This only updates the board.";
                  if (await ui.confirm(title, detail) && panel === token) await approve(ctx, view, card, approval);
                  continue;
                }
                approvalTarget(card, id => ctx.sessionManager.getEntry(id));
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
              assertCurrentCard(view, card, ctx.sessionManager.getSessionId());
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
    const card = view.cards.get(cmd.id ?? 0);
    const value = clean(cmd.value);
    const needsModel = ["run", "step", "model"].includes(cmd.action) || (cmd.action === "approve" && value === "Architecture");
    if (view !== board || cmd.revision < 0 || cmd.revision > view.revision ||
        (cmd.action !== "new" && card && cmd.revision < view.changed.get(card.id)!) ||
        (needsModel && cmd.revision < view.modelRevision)) throw new Error("Card or model changed. Refresh before continuing.");
    let createdId: number | undefined;
    if (cmd.action === "model") {
      const role = roles.find(r => r === cmd.role);
      if (!role || (value && !models(ctx).includes(value))) throw new Error("Choose an available model.");
      const model = value || undefined;
      pi.appendEntry(modelEntryType, { role, model });
      view.models[role] = model;
      view.modelRevision = ++view.revision;
    } else if (cmd.action === "new" || cmd.action === "learn") {
      if (!value) throw new Error("Enter the requested outcome.");
      if (cmd.action === "learn") {
        if (!card || !controls(card).task || card.pending) throw new Error("Choose a task that is not running.");
        assertCurrentCard(view, card, sessionId);
      }
      const createdIn = await workspace(ctx.cwd);
      if (view !== board || sessionId !== ctx.sessionManager.getSessionId()) throw new Error("Session changed. Reopen the form.");
      if (cmd.action === "learn" && card) assertCurrentCard(view, card, sessionId);
      if (cmd.directory !== createdIn.directory || cmd.branch !== createdIn.branch || createdIn.directory !== ctx.sessionManager.getCwd()) {
        throw new Error("Checkout changed. Review the current workspace.");
      }
      createdId = view.nextId;
      save(view, { id: createdId, sessionId, createdIn, stage: cmd.action === "new" ? "Backlog" : "Idea",
        source: cmd.action === "learn" ? card?.id : undefined, request: value, priority: "Normal", reports: {} });
    } else {
      if (!card) throw new Error("Unknown card.");
      const allowed = controls(card);
      assertCurrentCard(view, card, sessionId);
      const active = running.get(card.id);
      if (cmd.action === "guide" && card.pending && active?.card === card && !active.controller.signal.aborted && value) {
        const worker = roster(pi, ctx).find(agent => active.job ?
          agent.status === "running" && agent.ref?.session?.isStreaming && ownsWorker(active, agent) : agent.id === ctx.agent.id);
        if (!worker) throw new Error("Worker is not streaming yet or has finished. No guidance sent.");
        await message(pi, ctx, worker, value, card.pending);
      } else if (cmd.action === "stop" && active?.card === card) {
        stopCard(ctx, active);
      } else if (cmd.action === "approve" && value === allowed.approval && (value === "Architecture" || value === "Done")) {
        await approve(ctx, view, card, value);
      } else if ((cmd.action === "run" || cmd.action === "step") && allowed.step && allowed.step !== "Applying") {
        await start(ctx, view, card, allowed.step, cmd.action === "run" ? 1 : undefined);
      } else if (cmd.action === "revise" && allowed.revise && value) save(view, revise(card, value));
      else if (cmd.action === "priority" && allowed.priority && priorities.some(p => p === value)) {
        save(view, { ...card, priority: value as Card["priority"] });
      } else if (cmd.action === "skill" && allowed.skill && (!value || ctx.skills.some(s => s.name === value))) {
        save(view, { ...card, skill: value || undefined });
      } else if (cmd.action === "agents") {
        save(view, setDisabledRoles(card, cmd.value ? cmd.value.split(",") : []));
      } else if (cmd.action === "marketing") {
        save(view, setMarketing(card, value));
      } else if (cmd.action === "staff") {
        save(view, setStaffing(card, value));
      } else throw new Error("Action unavailable for this stage.");
    }
    if (ctx.sessionManager.getSessionFile()) await ctx.sessionManager.ensureOnDisk();
    return createdId;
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
      const view = currentBoard(ctx);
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
