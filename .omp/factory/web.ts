import { workspace } from "./workspace";
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { roster } from "./agents";
import { column, columns, controls, priorities, reportText, staffingChoices, teamSummary, type Board } from "./board";
import { optionalRoles, owner, team, workerResult } from "./team";

export interface Command {
  sessionId?: string;
  directory?: string;
  branch?: string;
  action: string;
  value: string;
  revision: number;
  id?: number;
  role?: string;
}

export function availableModels(ctx: ExtensionContext) {
  const available = ctx.models.list().map(model => `${model.provider}/${model.id}`);
  return [...new Set(available)].sort();
}

// The browser receives board data, not the session transcript, working tree or agent prompts.
export async function snapshot(pi: ExtensionAPI, ctx: ExtensionContext, board: Board, since: string | null) {
  const current = await workspace(ctx.cwd);
  const live = {
    current, sessionId: ctx.sessionManager.getSessionId(),
    revision: board.revision, busy: !ctx.isIdle() || ctx.hasPendingMessages() || [...board.cards.values()].some(card => card.pending),
    agents: roster(pi, ctx).map(({ id, status, model, started, progress }) => ({ id, status, model, started, progress })),
  };
  if (since === String(board.revision)) return live;
  return {
    ...live, team, owner, optionalRoles, priorities, columns, staffingChoices,
    models: availableModels(ctx), selectedModels: board.models, modelRevision: board.modelRevision,
    skills: ctx.skills.map(({ name, description }) => ({ name, description })),
    cards: [...board.cards.values()].map(card => ({
      id: card.id, revision: board.changed.get(card.id), request: card.request, stage: card.stage, priority: card.priority, column: column(card),
      createdIn: card.createdIn, startedIn: card.startedIn, worktree: card.worktree, sessionId: card.sessionId ?? live.sessionId,
      skill: card.skill, source: card.source, disabledRoles: card.disabledRoles, staffing: card.staffing, plan: card.plan, pending: !!card.pending,
      teamSummary: teamSummary(card), marketingOverride: card.marketingOverride,
      problem: card.problem, feedback: card.feedback, chatBuild: card.chatBuild ?? null, controls: controls(card),
    })),
  };
}

export function history(ctx: ExtensionContext, board: Board, id: number) {
  const card = board.cards.get(id);
  if (!card) return;
  const current = new Set(Object.values(card.reports));
  return board.history.get(id)?.map(item => {
    const entry = item.report ? ctx.sessionManager.getEntry(item.report) : undefined;
    const worker = workerResult(entry);
    return {
      label: item.label, role: item.role, agent: worker?.id, model: worker?.resolvedModel,
      text: item.report ? reportText(entry) || "Report unavailable" : undefined,
      superseded: item.report && !current.has(item.report) && card.rejection?.id !== item.report,
    };
  }).reverse();
}

interface Dashboard {
  state(since: string | null): object | Promise<object>;
  history(id: number): unknown;
  apply(command: Command): Promise<number | void>;
}

const baseHeaders = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self' http://127.0.0.1:*; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

export function serveDashboard(dashboard: Dashboard) {
  const key = crypto.randomUUID();
  let closed = false;
  const server = Bun.serve({
    hostname: "127.0.0.1", port: 0, development: false, maxRequestBodySize: 32_768,
    async fetch(request, host) {
      const url = new URL(request.url);
      const origin = `http://127.0.0.1:${host.port}`;
      const source = request.headers.get("Origin");
      // Other local Factory tabs must still supply this session's private capability.
      const peer = source && source !== origin && /^http:\/\/127\.0\.0\.1:\d+$/.test(source) && url.pathname.startsWith("/api/");
      const headers = peer ? { ...baseHeaders, "Access-Control-Allow-Origin": source,
        "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST",
        "Access-Control-Max-Age": "600", Vary: "Origin" } : baseHeaders;
      const error = (status: number, message: string) => Response.json({ error: message }, { status, headers });
      if (closed || request.headers.get("Host") !== `127.0.0.1:${host.port}` || (source && source !== origin && !peer)) {
        return error(403, "Not a local Factory request.");
      }
      if (peer && request.method === "OPTIONS") return new Response(null, { status: 204, headers });
      if (request.method === "GET") {
        const asset = url.pathname === "/" ? "index.html" : url.pathname === "/factory.js" ? "factory.js" :
          url.pathname === "/factory.css" ? "factory.css" : undefined;
        if (asset) return new Response(Bun.file(new URL(`./web/${asset}`, import.meta.url)), { headers });
      }
      if (request.headers.get("Authorization") !== `Bearer ${key}`) return error(401, "Open /factory-web in OMP.");
      if (request.method === "GET" && url.pathname === "/api/state") {
        return Response.json(await dashboard.state(url.searchParams.get("since")), { headers });
      }
      const match = /^\/api\/history\/(\d+)$/.exec(url.pathname);
      if (request.method === "GET" && match) {
        const entries = dashboard.history(Number(match[1]));
        return entries ? Response.json(entries, { headers }) : error(404, "Unknown card.");
      }
      if (request.method !== "POST" || url.pathname !== "/api/action") return error(404, "Unknown endpoint.");
      if (!source || request.headers.get("Content-Type") !== "application/json") return error(403, "Invalid submission.");
      const body = await request.json().catch(() => null);
      if (closed || !body || typeof body.action !== "string" || !Number.isSafeInteger(body.revision) ||
          ((body.action === "agents" || body.value !== undefined) && typeof body.value !== "string") ||
          (body.id !== undefined && !Number.isSafeInteger(body.id)) ||
          (body.role !== undefined && typeof body.role !== "string")) return error(400, "Invalid Factory action.");
      try {
        const createdId = await dashboard.apply({ action: body.action, value: body.value ?? "", revision: body.revision, id: body.id, role: body.role,
          sessionId: body.sessionId, directory: body.directory, branch: body.branch });
        return Response.json({ ...await dashboard.state(null), createdId }, { headers });
      } catch (cause) {
        return error(409, cause instanceof Error ? cause.message : "Action not completed. Check OMP.");
      }
    },
    error: () => new Response("Dashboard unavailable.", { status: 500, headers: baseHeaders }),
  });
  server.unref();
  // The fragment never reaches HTTP access logs. The client removes it on load.
  return {
    url: `http://127.0.0.1:${server.port}/#${key}`,
    stop() {
      closed = true;
      void server.stop(true);
    },
  };
}

export async function openDashboard(pi: ExtensionAPI, ctx: ExtensionContext, url: string, manual: boolean) {
  if (!manual) {
    const [program, ...args] = process.platform === "darwin" ? ["open", url] :
      process.platform === "win32" ? ["rundll32.exe", "url.dll,FileProtocolHandler", url] : ["xdg-open", url];
    const result = await pi.exec(program, args, { timeout: 5000 }).catch(() => undefined);
    if (result?.code === 0) return;
  }
  await ctx.ui.select("Private local link · copy into your browser, then press Esc. Do not share.", [url]);
}
