import { basename } from "node:path";
import type { ExtensionAPI, ExtensionContext, ExtensionTheme, Skill } from "@oh-my-pi/pi-coding-agent";
import { jsx, onCleanup, signal, type CanvasProps, type KeyEvent } from "@oh-my-pi/pi-tui";
import { padTo, truncate, visibleWidth, wrap } from "@oh-my-pi/pi-tui/text/width";
import { agentDetails, roster, type Agent } from "./agents";
import { locationLabel } from "./workspace";
import { clean, column, columns, controls, decision, inReview, lanes, nextStep, priorities, reportText, teamSummary, usesMarketing, type Board, type Card } from "./board";
import { owner, roles, team, workerResult, type Role, type TeamStep } from "./team";

const tabs = ["Overview", "Tasks", "Agents", "Reviews", "Skills", "Learning", "Team"] as const;
const workflow = "EM team → Product → You → EM → Build → Review → Security → QA → Product → You · Marketing if needed";
export interface Navigation {
  tab: typeof tabs[number];
  selected?: string;
  notice?: string;
}
interface Row {
  id: string;
  label: string;
  agent?: Agent;
  role?: Role;
  card?: Card;
  readOnly?: boolean;
  skill?: Readonly<Skill>;
  column?: number;
}
export interface Action { key: string; row?: Row }

interface Hit { x: number; y: number; width: number; height?: number; key?: string; id?: string }

function stageLabel(card: Card) {
  if (card.stage === "Backlog" && card.chatBuild) return "Needs verification";
  if (card.plan?.some(step => step === card.stage) && column(card) === 2) return "Awaiting review";
  return card.stage;
}

function assignment(card: Card) {
  const step = card.pending ? card.stage : nextStep(card);
  const role = step && owner[step as TeamStep];
  if (role) return `${card.pending ? "Working" : "Next"}: ${team[role].title} · ${step}`;
  if (decision(card)) return "Awaiting your approval";
  return card.stage;
}

function kanban(rows: Row[], selected: Row, width: number, height: number, theme: ExtensionTheme, hits: Hit[], top: number) {
  const size = Math.floor((width - 6) / columns.length);
  const capacity = Math.max(1, Math.floor((height - 5) / 4));
  const grid: string[] = [];
  for (const [index, title] of columns.entries()) {
    const items = rows.filter(row => row.column === index);
    const start = Math.max(0, items.indexOf(selected) - capacity + 1);
    const count = items.length <= capacity ? items.length : `${start + 1}–${start + capacity}/${items.length}`;
    const lines = [theme.style(index === selected.column ? "accent strong" : "muted", `${title.toUpperCase()}  ${count}`), ""];
    for (const row of items.slice(start, start + capacity)) {
      const card = row.card!;
      hits.push({ x: index * (size + 2), y: top + lines.length, width: size, height: 3, id: row.id });
      const state = (card.problem ? "! " : card.pending ? "› " : decision(card) ? "Approve · " : "") + stageLabel(card);
      const title = `${row === selected ? "›" : " "} #${card.id}${card.priority === "Normal" ? "" : "  " + card.priority}`;
      const color = card.problem ? "warning" : card.pending || decision(card) ? "accent" : card.stage === "Done" ? "success" : "muted";
      lines.push(row === selected ? theme.style("accent strong", title) : title,
        "  " + card.request.replaceAll("\n", " "), theme.fg(color, "  " + state), "");
    }
    for (let y = 0; y < 2 + capacity * 4; y++) {
      const cell = truncate(lines[y] ?? "", size, "…", true);
      grid[y] = index === 0 ? cell : grid[y] + "  " + cell;
    }
  }
  const card = selected.card!;
  grid.push(theme.fg("muted", "─".repeat(width)), theme.style("accent strong", `#${card.id}  ${assignment(card)}`) +
    `    /    ${teamSummary(card)}`,
    card.problem ? theme.fg("warning", card.problem) : card.request.replaceAll("\n", " "));
  return grid;
}

function details(ctx: ExtensionContext, board: Board, row: Row): string {
  if (row.agent) return agentDetails(row.agent);
  if (row.skill) return `skill://${row.skill.name}\n\n${row.skill.description}\n\n${row.skill.filePath}`;
  const sections: (string | undefined)[] = [];
  if (row.role) {
    const role = team[row.role];
    sections.push(`${role.title}  /  factory-${row.role}`, role.duty,
      `Model: ${board.models[row.role] ?? "OMP routing"}\n${role.skill ? `Skill: ${role.skill}` : "Built-in role instructions"}`,
      row.role === "manager" ? `Architecture: ${team.manager.architectureSkill}` : undefined, "DECISIONS & HANDOFFS");
  } else {
    const card = row.card!;
    sections.push(`#${card.id}  /  ${stageLabel(card)}  /  ${card.priority} priority`, card.request, card.issue, assignment(card),
      card.chatBuild && card.stage === "Backlog" ? `${card.chatBuild} work in chat locked the agent selection. Start at Intake to verify it; no approvals recorded.` : undefined,
      card.createdIn && `Created in: ${card.createdIn.directory} · ${card.createdIn.branch}`,
      card.worktree ? `Task worktree: ${card.worktree.directory} · ${card.worktree.branch} · base ${card.worktree.base.slice(0, 12)}` :
        card.startedIn && `${card.pending ? "Started" : "Last run"} in: ${card.startedIn.directory} · ${card.startedIn.branch}`,
      card.skill && `Skill: ${card.skill}`, card.source ? `Source: #${card.source}` : undefined,
      card.target && `Target: ${card.target}`, card.problem);
    if (lanes.some(s => s === card.stage)) {
      const allowed = controls(card);
      const marketing = usesMarketing(card);
      const undecided = !card.emTeam && !card.marketingOverride && allowed.marketing;
      const positioning = marketing ? " → Positioning" : undecided ? " → Positioning if selected" : "";
      const launch = marketing ? " → Launch kit" : undecided ? " → Launch kit if selected" : "";
      const disabled = card.disabledRoles?.map(role => team[role].title).join(", ");
      if (row.readOnly) sections.push("Read only. Open the original session to act on this task.");
      sections.push(teamSummary(card),
        `Task agents${allowed.agents ? "" : " locked"} · ${disabled ? `Disabled: ${disabled}` : "All available"}`,
        `EM intake → Product${positioning} → You → EM architecture → ${(card.plan ?? card.staffing ?? card.emTeam?.specialists)?.join(" → ") ?? "Specialists"}\n` +
        `Review → Security → QA → Product${launch} → You`);
      for (const lesson of board.cards.values()) {
        if (lesson.source === card.id) sections.push(`Learning #${lesson.id} · ${lesson.stage}: ${lesson.request}`);
      }
    }
    sections.push("HISTORY  /  newest first");
  }
  for (const [id, events] of board.history) {
    if (row.card && row.card.id !== id) continue;
    const card = board.cards.get(id)!;
    for (let i = events.length - 1; i >= 0; i--) {
      const item = events[i];
      if (row.role && row.role !== item.role) continue;
      let heading = `#${id} · ${item.label}`;
      if (item.report) {
        const entry = ctx.sessionManager.getEntry(item.report);
        const worker = workerResult(entry);
        if (worker) heading += ` · ${worker.id} · ${worker.resolvedModel ?? "model unavailable"}`;
        if (!Object.values(card.reports).includes(item.report) && item.report !== card.rejection?.id) heading += " · superseded";
        heading += `\n${reportText(entry) || "Report unavailable"}`;
      }
      sections.push(heading);
    }
  }
  return sections.filter(Boolean).join("\n\n");
}

function shortcuts(tab: Navigation["tab"], row?: Row) {
  const keys: Record<string, string> = {};
  if (row?.role) keys.c = "Choose model";
  if (row?.agent) {
    keys.m = "Message";
    if (row.agent.status === "running") keys.x = "Stop";
    keys.t = "Agent types";
  }
  const card = row?.readOnly ? undefined : row?.card;
  if (card?.pending) keys.x = "Stop work";
  if (card && !card.pending) {
    const allowed = controls(card);
    if (allowed.step) {
      if (allowed.task) keys.g = "Run team";
      keys.r = `${card.problem ? "Retry" : "Step"} ${allowed.step}`;
    }
    if (allowed.approval) keys.a = allowed.approval === "Architecture" ? "Approve plan & run team" :
      allowed.approval === "Applying" ? "Approve & apply" : `Approve → ${allowed.approval}`;
    if (allowed.revise) keys.f = "Request changes";
    if (allowed.agents) keys.e = "Task agents";
    if (allowed.staff) keys.w = "Staff";
    if (allowed.marketing) keys.m = "Marketing";
    if (allowed.task) keys.l = "Learn";
    if (allowed.priority) keys.p = "Priority";
    if (allowed.skill) keys.s = "Skill";
  }
  keys.n = tab === "Learning" ? "New idea" : row?.skill ? "Task with skill" : "New task";
  if (tab === "Tasks" || tab === "Overview") keys.i = "GitHub issue";
  if (tab !== "Skills" && !row?.readOnly) keys.d = card?.worktree ? "Task diff" : "Workspace diff";
  return keys;
}

function age(start?: number) {
  if (!start) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - start) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function openPanel(pi: ExtensionAPI, ctx: ExtensionContext, board: Board, nav: Navigation) {
  return ctx.ui.custom<Action | undefined>((ui, theme, _bindings, done) => {
    const accent = (s: string) => theme.style("accent strong", s);
    const muted = (s: string) => theme.fg("muted", s);
    const line = (s: string) => clean(s).replaceAll("\n", " ");
    let rows: Row[] = [];
    let index = 0;
    let inspection: string | undefined;
    let scroll = 0;
    let maxScroll = 0;
    let closed = false;
    const hits: Hit[] = [];
    const frame = signal(0);
    const refresh = () => frame.update(n => n + 1);
    const timer = ctx.setInterval(() => {
      if (!inspection && nav.tab !== "Skills") refresh();
    }, 750);
    onCleanup(() => ctx.clearTimer(timer));
    function close(action?: Action) {
      if (closed) return;
      closed = true;
      done(action);
    }
    function changeTab(tab: Navigation["tab"]) {
      nav.tab = tab;
      nav.selected = undefined;
      inspection = undefined;
    }
    function act(id: string) {
        if (closed) return;
        const row = rows[index];
        nav.notice = undefined;
        if (id === "ctrl+c" || id === "q") return close();
        if (id === "escape" || (id === "enter" && inspection)) {
          if (!inspection) return close();
          inspection = undefined;
        } else if (/^[1-7]$/.test(id)) changeTab(tabs[Number(id) - 1]);
        else if (!inspection && row?.column !== undefined && (id === "left" || id === "right")) {
          const target = id === "right" ? rows.find(r => r.column! > row.column!) : rows.findLast(r => r.column! < row.column!);
          if (target) nav.selected = rows.find(r => r.column === target.column)!.id;
        } else if (["left", "right", "tab", "shift+tab"].includes(id)) {
          const delta = id === "left" || id === "shift+tab" ? -1 : 1;
          changeTab(tabs[(tabs.indexOf(nav.tab) + delta + tabs.length) % tabs.length]);
        } else if (["up", "down", "k", "j", "pageUp", "pageDown", "home", "end"].includes(id)) {
          const size = id.startsWith("page") ? Math.max(1, ui.size().rows - 9) : 1;
          const move = (pos: number, last: number) => id === "home" ? 0 : id === "end" ? last :
            Math.max(0, Math.min(last, pos + (["up", "k", "pageUp"].includes(id) ? -size : size)));
          if (inspection) scroll = move(scroll, maxScroll);
          else if (rows.length) nav.selected = rows[move(index, rows.length - 1)].id;
        } else if (id === "enter" && row) {
          inspection = clean(details(ctx, board, row));
          scroll = 0;
        } else if (id === "t" && row?.agent) {
          const task = pi.getActiveTools().includes("task") && pi.getAllTools().find(tool => tool.name === "task");
          inspection = task ? clean(task.description.split("# Available Agents").at(-1)!) : "Task delegation is not enabled in this session.";
          scroll = 0;
        } else if (Object.hasOwn(shortcuts(nav.tab, row), id)) return close({ key: id, row });
        refresh();
    }
    return jsx("canvas", {
      onKey(key: KeyEvent) {
        if (key.kind !== "release") act(key.text?.toLowerCase() || key.id);
        return true;
      },
      onMouse(event: Parameters<NonNullable<CanvasProps["onMouse"]>>[0]) {
        if (event.action !== "press" || closed) return false;
        if (event.button === "wheel-up" || event.button === "wheel-down") {
          act(event.button === "wheel-up" ? "up" : "down");
          return true;
        }
        const x = event.col - 2;
        const hit = hits.find(h => x >= h.x && x < h.x + h.width && event.row >= h.y && event.row < h.y + (h.height ?? 1));
        if (!hit || event.button !== "left") return false;
        if (hit.key) act(hit.key);
        else if (hit.id === nav.selected) act("enter");
        else {
          nav.selected = hit.id;
          refresh();
        }
        return true;
      },
      paint(width: number) {
        frame();
        hits.length = 0;
        const height = ui.size().rows;
        const w = Math.max(1, width - 4);
        const compact = w < 76;
        const rule = muted("─".repeat(w));
        const fit = (s: string) => `  ${truncate(s, w)}`;
        const pair = (left: string, right: string) => padTo(left, Math.max(1, w - visibleWidth(right))) + right;
        const header = [pair(accent("OMP FACTORY") + muted(`   /   ${line(basename(ctx.cwd))}`),
          ctx.isIdle() ? muted("Main idle") : theme.fg("success", "Main running"))];
        const full = tabs.join("").length + tabs.length * 2;
        const gap = w >= full + 18 ? "   " : " ";
        let tabLine = "";
        for (const [i, tab] of tabs.entries()) {
          const key = String(i + 1);
          const label = w >= full + 6 || tab === nav.tab ? tab : w >= 46 ? tab.slice(0, 3) : "";
          const text = label ? `${key} ${label}` : key;
          hits.push({ x: visibleWidth(tabLine), y: 1, width: text.length, key });
          tabLine += (tab === nav.tab ? accent(text) : muted(text)) + gap;
        }
        header.push(tabLine, rule);
        if (nav.notice) header.push(theme.fg("warning", line(nav.notice)));
        if (height < 9) return [...header, "Increase terminal height. Esc closes."].slice(0, height).map(fit);
        const tasks: Card[] = [];
        const ideas: Card[] = [];
        for (const card of board.cards.values()) {
          if (lanes.some(stage => stage === card.stage)) tasks.push(card);
          else ideas.push(card);
        }
        const approvals = [...board.cards.values()].filter(decision);
        const waiting = tasks.filter(inReview);
        if (approvals.length && !inspection) {
          hits.push({ x: 0, y: header.length, width: w, key: "4" });
          header.push(theme.fg("warning", `Your approval needed (${approvals.length}) · 4 Reviews · ` +
            approvals.map(c => `#${c.id} ${c.stage}`).join("   ")));
        }
        const live = tasks.filter(card => card.pending);
        const lesson = ideas.find(card => card.pending);
        if (lesson) live.push(lesson);
        if (live.length && !inspection) {
          const place = live.length === 1 && (live[0].worktree ?? live[0].startedIn);
          const location = place ? ` · ${clean(locationLabel(place))}` : "";
          header.push(accent(`Running (${live.length}) · ${live.map(card => `#${card.id} ${card.stage}`).join("   ")}${location}`));
        }
        const grid = nav.tab === "Tasks" && tasks.length > 0 && w >= 88 && height >= 19;
        const body: string[] = [];
        let empty = "";
        if (nav.tab === "Team") {
          header.push(muted("  ROLE                            MODEL" + (w >= 84 ? "                         PRIMARY SKILL" : "")));
          rows = roles.map(role => {
            const member = team[role];
            const model = board.models[role] ?? "OMP routing";
            const label = padTo(member.title, 32) + (w >= 84 ? padTo(truncate(model, 26), 30) + (member.skill ?? "Role instructions") : model);
            const ids = live.filter(card => owner[card.stage as TeamStep] === role).map(card => `#${card.id}`);
            return { id: `role:${role}`, role, label: ids.length ? `${ids.join(", ")} active · ${label}` : label };
          });
        } else if (nav.tab === "Overview" || nav.tab === "Agents") {
          const agents = roster(pi, ctx);
          if (nav.tab === "Overview" && height >= 15) {
            const totals = [
              ["Active agents", agents.filter(a => a.status === "running").length],
              ["In progress", live.length],
              ["Review queue", waiting.length], ["Done", tasks.filter(c => c.stage === "Done").length],
            ] as const;
            if (w >= 60) {
              const cell = Math.floor(w / 4);
              header.push("", totals.map(([title]) => muted(padTo(title.toUpperCase(), cell))).join(""),
                totals.map(([, count]) => accent(padTo(String(count), cell))).join(""), "");
            } else header.push(`Agents ${totals[0][1]}   Work ${totals[1][1]}   Review ${totals[2][1]}   Done ${totals[3][1]}`);
          }
          header.push(muted(compact ? "  AGENT           STATE       ACTIVITY" : "  AGENT               STATE        ELAPSED   CURRENT ACTIVITY"));
          rows = agents.map(agent => {
            const activity = agent.id === ctx.agent.id && lesson ? `#${lesson.id} ${lesson.stage} · ${lesson.request}` : agent.activity;
            const label = padTo(line(agent.id), compact ? 16 : 20) + padTo(agent.status, compact ? 12 : 13) +
              (compact ? "" : padTo(age(agent.started), 10)) + (agent.progress == null ? "" : `${agent.progress}%  `) +
              line(activity || agent.model || "");
            return { id: `agent:${agent.id}`, agent, label };
          });
        } else if (nav.tab === "Skills") {
          header.push(muted(`LOADED SKILLS  /  ${ctx.skills.length}     Enter to inspect, N to attach to a new task`));
          rows = ctx.skills.map(skill => ({ id: `skill:${skill.name}`, label: padTo(line(skill.name), compact ? 28 : 38) + line(skill.description), skill }));
          empty = "No skills loaded. Start OMP with --skill ./skills.";
        } else {
          const choices = nav.tab === "Learning" ? ideas : nav.tab === "Reviews" ? [...new Set([...approvals, ...waiting])] : tasks;
          if (nav.tab === "Learning") {
            const failures = [...board.failures].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
            header.push(muted("REPEATED TOOL ERRORS  /  SESSION"), failures.length ? failures.map(([name, n]) => `${line(name)} ×${n}`).join("   ") : "No repeated errors recorded.", "");
          }
          if (nav.tab === "Tasks" && !grid && w >= 62 && height >= 14) {
            const active = new Map<string, number>();
            for (const task of tasks) active.set(stageLabel(task), (active.get(stageLabel(task)) ?? 0) + 1);
            header.push(muted([...active].map(([stage, count]) => `${stage} ${count}`).join("   /   ") || workflow), "");
          }
          if (!grid) header.push(muted(compact ? "  ID    STAGE              REQUEST" : "  ID     PRIORITY   STAGE                  REQUEST"));
          choices.sort((a, b) => (nav.tab === "Reviews" ? Number(!!decision(b)) - Number(!!decision(a)) : 0) ||
            column(a) - column(b) || priorities.indexOf(a.priority) - priorities.indexOf(b.priority) || a.id - b.id);
          const sessionId = ctx.sessionManager.getSessionId();
          rows = choices.map(card => {
            const readOnly = !!card.sessionId && card.sessionId !== sessionId;
            if (grid) return { id: `card:${card.id}`, label: "", card, readOnly, column: column(card) };
            const status = (card.problem ? "! " : card.pending ? "› " : "") + stageLabel(card);
            const label = padTo(`#${card.id}`, compact ? 6 : 7) + (compact ? "" : padTo(card.priority, 11)) +
              padTo(status, compact ? 19 : 23) + line(card.request);
            return { id: `card:${card.id}`, label, card, readOnly };
          });
          empty = nav.tab === "Reviews" ? "No changes awaiting review." : nav.tab === "Learning" ? "Press N to record a lesson or L on a task to link feedback." : "Create a task with N or select a GitHub issue with I.";
        }
        index = Math.max(0, rows.findIndex(row => row.id === nav.selected));
        const row = rows[index];
        if (row?.id !== nav.selected) inspection = undefined;
        nav.selected = row?.id;
        const keys: string[] = [];
        const buttons: Hit[] = [];
        for (const [key, name] of Object.entries(shortcuts(nav.tab, row))) {
          const item = accent(`[${key.toUpperCase()}]`) + " " + name;
          const last = keys.at(-1);
          if (!last || visibleWidth(last) + 2 + visibleWidth(item) > w) keys.push("");
          const i = keys.length - 1;
          if (keys[i]) keys[i] += "  ";
          buttons.push({ x: visibleWidth(keys[i]), y: i, width: visibleWidth(item), key });
          keys[i] += item;
        }
        const navigation = grid ? "Tab Views   ← → Column   ↑↓ Task" : "← → Tabs   ↑↓ Select";
        const footer = [rule, ...keys.slice(0, Math.max(1, height - 8)),
          muted(inspection ? "Esc Back   ↑↓ Scroll   PgUp/PgDn   Q Close" : "Esc Close   Enter Inspect   " + navigation)];
        for (const button of buttons) {
          if (button.y < footer.length - 2) hits.push({ ...button, y: height - footer.length + 1 + button.y });
        }
        hits.push({ x: 0, y: height - 1, width: 9, key: "escape" });
        if (!inspection && row) hits.push({ x: 12, y: height - 1, width: 13, key: "enter" });
        if (inspection) {
          header.splice(3, header.length - 3);
          const maxRows = Math.max(1, height - header.length - footer.length);
          const content = wrap(inspection, w);
          maxScroll = Math.max(0, content.length - maxRows);
          scroll = Math.min(scroll, maxScroll);
          body.push(...content.slice(scroll, scroll + maxRows));
        } else if (grid) {
          body.push(...kanban(rows, row, w, height - header.length - footer.length, theme, hits, header.length));
        } else {
          const space = Math.max(1, height - header.length - footer.length);
          const overview = nav.tab === "Overview" && space >= 7;
          const preview = (row?.role || row?.card) && space >= 5;
          const available = overview ? space - 5 : preview ? space - 3 : space;
          const start = Math.max(0, index - available + 1);
          for (const entry of rows.slice(start, start + available)) {
            hits.push({ x: 0, y: header.length + body.length, width: w, id: entry.id });
            body.push(entry === row ? accent(`› ${entry.label}`) : `  ${entry.label}`);
          }
          if (!row) body.push(muted(empty));
          if (overview) {
            const next = tasks.find(c => c.stage !== "Done" && !c.pending);
            body.push("", muted("DELIVERY TEAM  /  7 Team to configure models"), workflow);
            body.push(next ? `#${next.id}  ${assignment(next)} · ${line(next.request)}` : muted(`${tasks.filter(c => c.stage !== "Done").length} open tasks  /  ${ctx.skills.length} loaded skills`));
          } else if (preview && row.role) {
            body.push(rule, accent(`factory-${row.role}  /  ${team[row.role].skill ?? "Role instructions"}`), team[row.role].duty);
          } else if (preview && row.card) {
            body.push(rule, accent(assignment(row.card)), row.card.problem ? theme.fg("warning", row.card.problem) : line(row.card.request));
          }
        }
        const output = [...header, ...body];
        while (output.length + footer.length < height) output.push("");
        return [...output.slice(0, height - footer.length), ...footer].map(fit);
      },
    });
  }, { overlay: true, fullscreen: true, mouse: "click" });
}
