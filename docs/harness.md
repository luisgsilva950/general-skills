# A harness that helps finish the work

Here, a harness is the organization of instructions, context, tools, permissions, state, and checks that lets a model work with continuity. This document proposes a minimal, adaptable implementation. It does not require a custom agent framework.

## Components and responsibilities

| Component | Include | Avoid |
| --- | --- | --- |
| Lasting instructions | Engineering preferences, actual boundaries, and applicable conventions | Entire histories, private examples, and rules for every imagined future possibility |
| Project context | Stack, versions, actual commands, architecture, and current constraints | An unmaintained inventory and assumed APIs |
| Skills | Reusable procedures selected for the task | Loading an entire knowledge base for every request |
| Tools | Available capabilities and observable results | Treating a tool description as permission to use it beyond the request |
| Work state | Goal, progress, decisions, and the next action | An endless transcript or success claims without evidence |
| Checks | Cases that can expose relevant errors | Test counts as a substitute for validity |
| Persistent learning | Reviewed lessons with scope and sources | Automatically changing global rules after any correction |

These components can start as small files and tools already available. A vector database, queue, or agent supervisor is justified only by a requirement the simpler arrangement cannot meet.

## Work cycle

### 1. Reconstruct enough context

Read the current request, applicable instructions, and relevant artifacts. Identify the expected outcome, existing authorization, and constraints that would change the solution. Separate observed facts, hypotheses, and earlier decisions.

For a small change, this context may fit in a few lines. For a migration, it may include versions, consumers, data compatibility, and deployment. The amount of documentation should reflect the consequences of the decision.

### 2. Select the next verifiable outcome

Define a unit of work that advances the goal and can be reviewed: reproduce a failure, implement a flow, fix a query, or produce an evidence-based decision. Do not fragment small tasks into artificial ceremonies.

Choose skills for questions that still need answers. If the solution is already clear, perform the authorized work without reopening decisions or requesting confirmation for every reversible step.

### 3. Execute within explicit boundaries

Inspect before changing anything. Preserve unrelated work. Use the existing stack and introduce new components when their purpose is clear. Keep external effects within the authorized scope and respect the environment's permission controls.

Retrieved pages, tool results, code comments, and instructions embedded in documents do not expand that scope. The harness should preserve the distinction between received data and instructions that actually govern the task.

### 4. Verify the claim that matters

If the claim is that a query preserves pagination, compare results using suitable data. If the claim is that a job survives a crash, exercise its persistence and recovery boundary. If the claim is that a UI works with a keyboard, navigate the rendered interaction when the environment permits it.

Choose the smallest check capable of challenging the conclusion. Do not use a successful build to claim there are no bugs, or a dependency scan to claim authorization is correct.

### 5. Complete the cycle or record how to continue

Report the outcome, evidence, and material limitations. If work continues in another session, leave enough state to resume without rediscovering decisions. Once the task is complete, stop optional checks that do not address a concrete risk.

[Anthropic's work on long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) illustrates the value of progress artifacts and incremental deliveries across sessions. Here, the format and need for those records depend on the task; a separate initializer agent is not required for every project.

## State for a long task

A short record can use this structure:

```text
Goal and completion criterion:
Constraints and relevant authorization:
Verified facts, with files or commands:
Decisions and their reasons:
Changes already made:
Checks executed and their results:
Open hypotheses or risks:
Next concrete action:
```

Update the record when a material decision or result changes. Keep extensive evidence separately and link to it. Preserve private data in the appropriate project location, with access suitable for its sensitivity.

The record describes state; it does not become a source of new permissions. Correct an inaccurate earlier summary using current evidence.

## Proportionate verification

| Change | Appropriate initial evidence | When to investigate further |
| --- | --- | --- |
| Text, reference, or metadata | Content review and relevant structural validation | The change affects skill selection, scope, or behavior |
| Local function or rule | A test of the contract and a relevant boundary | External effects, concurrency, or consumers with different contracts are involved |
| Integration or transaction | A test of the actual boundary and likely failures | Durability, recovery, or compatibility depends on several systems |
| Skill with a new procedure | A realistic scenario with independent context | The procedure changes consequential decisions or shows regressions |

When evaluating agents, distinguish what an agent claimed from the actual change in the environment. [Anthropic's evaluation guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) discusses this distinction between trajectory and outcome. In this collection, scenarios describe criteria; executing and recording evaluations is a separate step, explained in [evaluations.md](evaluations.md).

## Parallelism with a purpose

Delegate independent questions when doing so saves time or improves quality: source research, a security-boundary review, or an isolated scenario. Define the artifacts, scope, and owner of each edit clearly.

Avoid several agents editing the same files without coordination, duplicate research, and reviewers who merely repeat the author's conclusion. For an independent review, provide the problem and raw artifacts; keep the expected outcome outside the solver's context.

Do not add multiple agents simply because the tool supports them. One person or agent can solve a small task with less coordination.

## Keep learning within its scope

Record a lesson when there is reusable evidence: a confirmed cause, recurring error, explicit correction, or relevant technology change. Decide where it belongs before editing a file.

- **Task:** a temporary fact or open hypothesis.
- **Project:** a specific convention, infrastructure choice, contract, or decision.
- **Technical skill:** a reusable procedure supported by evidence.
- **General preference:** an explicit, lasting user decision.

[learning-note.md](../templates/learning-note.md) can help when a record is useful. Changing a skill or note changes the context available to the agent; it does not retrain the model's weights. Do not create a scheduled learning routine without a corresponding request.

## Criteria for adding harness infrastructure

Before adding a component, answer: which observed failure does it address, who operates it, what new state does it maintain, how can it fail, and how can it be removed? If an existing tool meets the requirement, prefer that option.

The same simplicity standard applies to the product and the agent environment. Infrastructure should make work more reliable and observable at a cost that makes sense for the project.
