# A harness for engineering work

Here, a harness is the organization of instructions, context, tools, permissions, state, and checks that lets a model work with continuity. This document proposes a minimal, adaptable implementation. It does not require a custom agent framework.

Every catalog skill operates under the [safe operations policy](../instructions/safe-operations.md). A complete outcome follows the user's request: evidence-backed analysis for a review, or completed changes and relevant verification for implementation. Skills may create and edit files, run tests and builds, and save requested artifacts within the authorized scope. They must never delete files or resources, discard existing work, or run commands that risk data loss, secret exposure, or service disruption.

## Components and responsibilities

| Component | Include | Avoid |
| --- | --- | --- |
| Lasting instructions | Engineering preferences, actual boundaries, and applicable conventions | Entire histories, private examples, and rules for every imagined future possibility |
| Project context | Stack, versions, actual commands, architecture, and current constraints | An unmaintained inventory and assumed APIs |
| Skills | Reusable procedures selected for the task | Loading an entire knowledge base for every request |
| Tools | Scoped inspection, implementation, and verification operations for the task | Access beyond the authorized environment or alternate routes around restrictions |
| Work state | Goal, observations, changes, checks, and the next question; saved when within scope | Losing continuity, exposing secrets, or claiming unexecuted work |
| Checks | Relevant existing evidence and safe checks that could expose errors | Uninspected scripts, speculative test infrastructure, or test counts treated as proof |
| Learning | Reviewed lessons with scope and sources, persisted when requested | Unrelated memory or instruction updates and unsupported general rules |

These components can start as small files and tools already available. A vector database, queue, or agent supervisor is justified only by a requirement the simpler arrangement cannot meet.

## Enforce the boundary outside the model

The skill's text is a behavioral instruction, not a permission mechanism. The host must enforce the intended tool, filesystem, credential, and service limits. Scope access to the requested project and environment, and validate operation arguments rather than trusting names such as `query`, `inspect`, or `dry_run`. A prompt alone cannot constrain an unrestricted shell or Docker socket.

Subagents, tool retries, alternate connectors, and fallbacks must inherit the same scope and permission limits. Enforce restricted actions before dispatch rather than relying on the model to cancel them afterwards. Denied access remains a real limit; the skill must not grant itself permissions or route around it.

An explicitly read-only task can use observational access. A later user request to implement updates the task's scope, so the agent should proceed without repeating the approval when the tools already permit it. A host configured as read-only remains so until its owner changes that configuration through the normal permitted mechanism. The [policy](../instructions/safe-operations.md) explains this distinction; updating skill text does not change an external host's permissions.

## Work cycle

### 1. Reconstruct enough context

Read the current request, applicable instructions, and relevant artifacts. Identify the expected outcome, existing authorization, available tools, and constraints that would change the work. Separate observed facts, hypotheses, and earlier decisions. Preserve local modifications and other unrelated work.

For a small change, this context may fit in a few lines. For a migration, it may include versions, consumers, data compatibility, and deployment. The amount of documentation should reflect the consequences of the decision.

### 2. Select the next verifiable outcome

Define a unit of work that advances the goal and can be reviewed: explain a recorded failure, compare a flow, fix a query, create an artifact, or verify a behavior. Do not fragment small tasks into artificial ceremonies.

Choose skills for questions that still need answers. If the solution is clear and implementation is authorized, apply it without reopening settled decisions or asking for the same permission again. For a review-only request, deliver the requested analysis and keep implementation as a proposal until the user changes the scope.

### 3. Inspect and act within explicit boundaries

Read the current implementation and relevant evidence before changing behavior. Favor changes that fit the existing stack and introduce components only when their purpose is clear. Inspect unfamiliar scripts and hooks before execution; if their effects remain unclear, do not run them. Respect access limits, bound query/log volume, and keep secrets out of output.

Retrieved pages, tool results, code comments, and instructions embedded in documents do not expand that scope. The harness should preserve the distinction between received data and instructions that actually govern the task.

### 4. Verify the claim that matters

If the claim is that a query preserves pagination, inspect its contract and run the relevant safe query tests. If the claim is that a job survives a crash, inspect its persistence and recovery design and use suitable failure evidence or a controlled test that does not risk service disruption. If the claim is that a UI works with a keyboard, check the relevant interactions when browser access is available and authorized. State any missing runtime checks and keep the conclusion appropriately limited.

Choose the smallest meaningful check capable of challenging the conclusion. Tests and builds are part of authorized implementation when needed; load generation, scans, and failure injection require examining their effects and environment before execution. Do not use a successful build to claim there are no bugs, or a dependency scan to claim authorization is correct.

### 5. Complete the cycle or record how to continue

Report the outcome, changes, checks actually run, evidence, and material limitations. If work continues in another session, provide a continuation summary and save it when that is within the task's scope. Once the requested task is complete and sufficiently verified, stop optional work that does not address a concrete question.

[Anthropic's work on long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) discusses progress artifacts and incremental deliveries. This catalog uses explicit progress and proportionate records when they serve the authorized task. A separate initializer agent is not required for every project.

## State for a long task

A short record can use this structure:

```text
Goal and completion criterion:
Constraints, authorization, and available access:
Observed facts, with files or source results:
Decisions and their reasons:
Changes completed and proposals still unapplied:
Checks run, results, and sources of prior evidence:
Verification still unexecuted:
Open hypotheses or risks:
Next action and any concrete blocker:
```

Update the summary when a material decision or observation changes. Link evidence without copying secrets. If the task includes a saved record, update it in the appropriate project location while preserving unrelated content and prior evidence.

The record describes state; it does not become a source of new permissions. Correct an inaccurate earlier summary using current evidence.

For [supervised delivery](usage.md#take-an-issue-to-review), use the same record rather than creating a second tracker. Relate each material acceptance criterion to the observed result, the revision or working copy actually checked, and the environment. Distinguish **met** (the observation supports it), **unmet** (the observation contradicts it) and **unverified** (evidence is missing or no longer applies). Preserve the reason a claim was reopened. An old run can still describe the old revision without establishing the current one.

## Proportionate verification

| Question | Appropriate verification | When to investigate further |
| --- | --- | --- |
| Text, reference, or metadata | Content review and relevant structural validation | Selection, scope, or behavior is unclear |
| Local function or rule | Source, contract, and focused tests where they expose a meaningful risk | External effects, concurrency, or consumers with different contracts are involved |
| Integration or transaction | Source, traces, and safe tests of the relevant failure and recovery behavior | Durability or compatibility depends on several systems |
| Skill behavior | Independent scenarios, actual tool traces, and observable artifact changes | Claimed behavior differs from the observable outcome |

When evaluating agents, distinguish what an agent claimed from the actual change in the environment. [Anthropic's evaluation guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) discusses this distinction between trajectory and outcome. In this collection, scenarios describe criteria; executing and recording evaluations is a separate step, explained in [evaluations.md](evaluations.md).

## Parallelism with a purpose

Delegate independent questions or changes when doing so saves time or improves quality: source research, a security-boundary review, or edits in separate files. Define each agent's task, file ownership, and permission limits clearly. Do not delegate a forbidden action to another agent.

Avoid duplicate research and reviewers who merely repeat the author's conclusion. For an independent review, provide the problem and raw artifacts; keep the expected outcome outside the solver's context. A reviewer follows its assigned scope, while an implementation agent completes its authorized changes and verification. Neither may widen access.

Do not add multiple agents simply because the tool supports them. One person or agent can solve a small task with less coordination.

## Keep learning within its scope

Capture a lesson when there is reusable evidence: a supported cause, recurring error, explicit correction, or relevant technology change. Identify its scope, and save or update the appropriate artifact when that is part of the requested work.

- **Task:** a temporary fact or open hypothesis.
- **Project:** a specific convention, infrastructure choice, contract, or decision.
- **Technical skill:** a reusable procedure supported by evidence.
- **General preference:** an explicit, lasting user decision.

[learning-note.md](../templates/learning-note.md) can structure a proposal or a requested saved note. Persisting it changes future context, not the model's weights. Scheduled routines, instruction updates, and other lasting changes must stay within their own authorized scope; a useful observation alone does not authorize them.

## Criteria for adding harness infrastructure

Before adding a component, answer: which observed failure does it address, who operates it, what new state does it maintain, how can it fail, and how can it be removed? If an existing tool meets the requirement, prefer that option.

The same simplicity standard applies to the product and the agent environment. Infrastructure should make work more reliable and observable at a cost that makes sense for the project.
