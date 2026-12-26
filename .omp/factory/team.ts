import type { SessionEntry } from "@oh-my-pi/pi-coding-agent";

export const team = {
  manager: { title: "Technical Engineering Manager", skill: "deliver-software-changes", architectureSkill: "design-contracts-and-invariants", duty: "Frame risks for Product, design the approved change and assign work and corrections." },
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

export function assignments(text: string): Specialist[] | undefined {
  const lines = text.split("\n");
  const plan = lines.at(-2)?.match(/^ASSIGN:\s*(.+)$/)?.[1];
  if (!plan || lines.slice(0, -2).some(line => line.startsWith("ASSIGN:"))) return;
  const names = plan.split(",").map(s => s.trim());
  if (new Set(names).size === names.length && names.every((s): s is Specialist => specialists.some(name => name === s))) return names;
}

// Main is a relay. Only a native, single-worker task can produce evidence. Supply the
// exact assignment before OMP's approval gate; never trust a model to copy the handoff.
export interface Job {
  role: Role;
  name: string;
  task: string;
  model?: string;
  callId?: string;
  spawned?: boolean;
}

export function claim(job: Job, callId: string, input: Record<string, unknown>) {
  const agent = `factory-${job.role}`;
  const batch = Array.isArray(input.tasks);
  const items = batch ? input.tasks as Record<string, unknown>[] : [input];
  if (job.callId || items.length !== 1 || items[0]?.agent !== agent) {
    return { block: true, reason: job.callId ? "Already dispatched. Finish without another tool call." : `Call task with only ${agent}.` };
  }
  const item = {
    agent, name: job.name, solutionSpace: team[job.role].duty,
    ...(Array.isArray(items[0].steps) ? { steps: [job.task] } : { task: job.task }),
  };
  job.callId = callId;
  return { input: batch ? { context: "Handle only this Factory assignment.", tasks: [item] } : item };
}

export function route(job: Job, event: { agent: string; invocationKind: string; parentToolCallId?: string; itemIndex?: number }) {
  if (!job.callId || job.spawned || event.invocationKind !== "task" || event.parentToolCallId !== job.callId ||
      event.itemIndex !== 0 || event.agent !== `factory-${job.role}`) {
    return { block: true, reason: "Not the assigned Factory worker." };
  }
  job.spawned = true;
  // Only explicit operator selections override OMP's normal agent routing.
  if (job.model) return { model: job.model, note: "Factory team selection" };
}

interface WorkerResult {
  agent: string;
  id: string;
  assignment?: string;
  task: string;
  output: string;
  resolvedModel?: string;
  exitCode: number;
  truncated?: boolean;
  aborted?: boolean;
  error?: string;
}

export function workerResult(entry?: SessionEntry): WorkerResult | undefined {
  if (entry?.type !== "message" || entry.message.role !== "toolResult" || entry.message.toolName !== "task" || entry.message.isError) return;
  const details = entry.message.details as { results?: WorkerResult[]; async?: unknown } | undefined;
  if (details?.async || details?.results?.length !== 1) return;
  const result = details.results[0];
  if (result?.exitCode !== 0 || result.aborted || result.error || result.truncated || !result.id ||
      typeof result.output !== "string" || typeof result.task !== "string") return;
  return result;
}
