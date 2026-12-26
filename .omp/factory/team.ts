import type { SessionEntry, SingleResult, TaskToolDetails } from "@oh-my-pi/pi-coding-agent";

export const team = {
  manager: { title: "Technical Engineering Manager", skill: "deliver-software-changes", architectureSkill: "design-contracts-and-invariants", duty: "Choose specialists and decide whether Marketing is needed at Intake. Design the approved change and assign work and corrections." },
  product: { title: "Product Manager", skill: "specify-software-changes", duty: "Specify scope and criteria, then assess the verified delivery." },
  marketing: { title: "Marketing & Paid Acquisition", skill: null, duty: "Plan positioning and draft launch copy and paid experiments. No publishing or spend." },
  frontend: { title: "Frontend Developer", skill: "design-system-development", duty: "Implement and exercise the client and user interface." },
  backend: { title: "Backend Developer", skill: "write-simple-code", duty: "Implement and test application, service and data behavior." },
  devops: { title: "DevOps Engineer", skill: "deliver-software-changes", duty: "Validate local build, CI and operations changes. No deployment." },
  reviewer: { title: "Code Reviewer", skill: "write-simple-code", duty: "Inspect the candidate and report defects independently." },
  security: { title: "Security Engineer", skill: "secure-application-design", duty: "Check access, data and trust boundaries independently." },
  qa: { title: "QA Engineer", skill: "deliver-software-changes", duty: "Exercise the real entry point against each approved criterion." },
} as const;
export type Role = keyof typeof team;
export const roles = Object.keys(team) as Role[];
export const optionalRoles = ["marketing", "frontend", "backend", "devops"] as const satisfies readonly Role[];
export type OptionalRole = typeof optionalRoles[number];
export const owner = {
  Intake: "manager", Specification: "product", Architecture: "manager",
  Positioning: "marketing", Launch: "marketing",
  Frontend: "frontend", Backend: "backend", DevOps: "devops",
  Review: "reviewer", Security: "security", Acceptance: "qa", Delivery: "product",
} as const satisfies Record<string, Role>;
export type TeamStep = keyof typeof owner;
export const specialists = ["Frontend", "Backend", "DevOps"] as const;
export type Specialist = typeof specialists[number];
export const verification = ["Review", "Security", "Acceptance", "Delivery"] as const;

function rosterLine(text: string, prefix: "TEAM:" | "ASSIGN:") {
  const lines = text.split("\n");
  const line = lines.at(-2);
  if (!line?.startsWith(prefix) || lines.slice(0, -2).some(s => s.trimStart().startsWith(prefix))) return;
  const names = line.slice(prefix.length).split(",").map(s => s.trim());
  if (new Set(names).size === names.length) return names;
}

function isSpecialist(value: string): value is Specialist {
  return specialists.some(name => name === value);
}

export interface IntakeTeam {
  specialists: Specialist[];
  marketing: boolean;
}

export function intakeTeam(text: string): IntakeTeam | undefined {
  const names = rosterLine(text, "TEAM:");
  if (!names) return;
  const selected = names.filter(isSpecialist);
  const marketing = names.includes("Marketing");
  if (selected.length && selected.length + Number(marketing) === names.length) return { specialists: selected, marketing };
}

export function assignments(text: string): Specialist[] | undefined {
  const names = rosterLine(text, "ASSIGN:");
  if (names?.every(isSpecialist)) return names;
}

export interface Job {
  role: Role;
  name: string;
  task: string;
  model?: string;
  callId: string;
  spawned?: boolean;
  workerId?: string;
}

export function isFactoryAgent(agent: unknown) {
  return typeof agent === "string" && agent.startsWith("factory-") && roles.some(role => agent === `factory-${role}`);
}

export function route(job: Job, event: { agent: string; invocationKind: string; parentToolCallId?: string; itemIndex?: number }) {
  if (job.spawned || event.invocationKind !== "task" || event.parentToolCallId !== job.callId ||
      event.itemIndex !== 0 || event.agent !== `factory-${job.role}`) {
    return { block: true, reason: "Not the assigned Factory worker." };
  }
  job.spawned = true;
  // Only explicit operator selections override OMP's normal agent routing.
  if (job.model) return { model: job.model, note: "Factory team selection" };
}

export const reportEntryType = "general-skills.omp-factory.report.v1";
type Report = Pick<SingleResult, "agent" | "id" | "output" | "resolvedModel"> & { callId: string };

function singleResult(details?: TaskToolDetails) {
  if (details?.async || details?.results?.length !== 1) return;
  const result = details.results[0];
  if (result?.exitCode !== 0 || result.aborted || result.error || result.truncated || !result.id ||
      typeof result.output !== "string" || typeof result.task !== "string") return;
  return result;
}

// Bind evidence before dropping the assignment, which can itself contain earlier reports.
export function verifiedReport(job: Job, result: { isError?: boolean; details?: TaskToolDetails }): Report | undefined {
  const worker = !result.isError && job.spawned ? singleResult(result.details) : undefined;
  if (!worker || worker.agent !== `factory-${job.role}` || (worker.assignment ?? worker.task) !== job.task ||
      (job.workerId && worker.id !== job.workerId)) return;
  const { agent, id, output, resolvedModel } = worker;
  return { callId: job.callId, agent, id, output, resolvedModel };
}

function isReport(data: unknown): data is Report {
  return !!data && typeof data === "object" && "agent" in data && isFactoryAgent(data.agent) &&
    "id" in data && typeof data.id === "string" && "callId" in data && typeof data.callId === "string" &&
    "output" in data && typeof data.output === "string" &&
    (!("resolvedModel" in data) || data.resolvedModel === undefined || typeof data.resolvedModel === "string");
}

export function workerResult(entry?: SessionEntry) {
  if (entry?.type === "custom" && entry.customType === reportEntryType && isReport(entry.data)) return entry.data;
  // Older sessions stored the evidence in Main's native tool messages.
  if (entry?.type === "message" && entry.message.role === "toolResult" && entry.message.toolName === "task" && !entry.message.isError) {
    return singleResult(entry.message.details as TaskToolDetails | undefined);
  }
}
