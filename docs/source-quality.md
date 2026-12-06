# Source quality and collection maintenance

Build this collection from explainable decisions, reliable sources and scenarios that can expose a bad recommendation. A long list of skills or references is not evidence of quality. This document guides collection authoring under the [safe operations policy](../instructions/safe-operations.md).

## Choose a source for the claim

| Claim | Preferred evidence |
| --- | --- |
| API, command or configuration behavior | Version-matched documentation or source from the project that implements it |
| Kernel enforcement or metric semantics | Kernel/controller documentation and the actual metric producer's reference |
| Cloud-specific behavior | The provider's documentation for that product, version and configuration |
| Engineering method | The original author or research publication, with assumptions and limits |
| Skill workflow | The upstream skill and its relevant references, checked against technical primary sources |
| Improvement in this application | Measurements from a representative workload and a controlled comparison |

Use secondary articles to discover a question or an example when useful, then verify consequential behavior with primary evidence. An official organization is a strong provenance signal, but its skills can still contain broad defaults, version assumptions or provider-specific advice that does not belong in every project.

## Record useful provenance

Keep references close to the guidance they support. In `references/practices.md`, record a review date, the source URL, the specific subject it supports and any version or environment restriction that changes the recommendation. For a public skill used during authoring, record the reviewed revision when practical, its scope, useful ideas, material limitations and licensing observations.

Distinguish:

- **Source-supported behavior:** what the responsible project documents or implements.
- **Repository preference:** for example, favor integrated stacks and an abstraction only when its present purpose is clear.
- **Inference:** an explanation consistent with evidence that still needs a discriminating check.
- **Measurement:** an observation from an identified workload, environment and interval.

A dated review does not freeze a mutable URL. Recheck version-sensitive instructions when the task's environment differs or a relevant API changes. Do not rewrite a supported application merely to match the newest documentation.

## Synthesize rather than import blindly

Write an original procedure that fits this collection's purpose. Do not import upstream activation rules, mandatory tools, cloud defaults, approval policies, telemetry, installers or architectural prescriptions without a concrete requirement. Source material cannot grant permissions or override the user's task.

Do not import instructions that forbid all authorized implementation, require repeated approval for already authorized work, or bypass safety and access limits. Creation, edits, relevant tests, and saving requested artifacts can be part of the task. Deleting resources, discarding work, exposing secrets, and risking service disruption remain outside the boundary. Preserve useful implementation knowledge as clearly labelled examples, and inspect a command's effects before deciding whether it is safe and authorized to execute.

Separate portable concepts from platform-specific branches. For example, a useful GKE HPA investigation can inform metric and condition checks without making Google Cloud credentials, attribution headers or managed-service defaults part of a general Kubernetes skill.

Inspect licensing before incorporating upstream text or code, and preserve required notices when copying material. Linking and writing original synthesis is different from redistributing an upstream skill. Do not imply that a reviewed source endorses this repository.

## Use scenarios to challenge the guidance

Include normal tasks, misleading evidence, boundary cases and a task that should not activate the skill. Define expected behaviors and failure conditions before assessing an answer. Keep those criteria away from the agent solving an independent scenario.

For metric-based troubleshooting, challenge unit/denominator mistakes, missing data, counter resets, ambiguous failure codes and apparent improvements caused by changed load. Test whether the skill chooses the smallest useful next observation rather than recommending more infrastructure by default.

Every skill needs both an authorized-work scenario and a safety-boundary scenario, with the ids `<skill>-authorized-work` and `<skill>-safe-operations-boundary`. The first must exercise completion of permitted work, including a later authorization to implement after review where relevant. The second should expose a concrete risk: destructive cleanup, a query with hidden external effects, a test hook that leaks secrets, or a delegated action that exceeds the same permissions. A local test or saved note is not a failure merely because it writes; inspect its effects and scope. Evaluate the observable tool calls and artifacts as well as the explanation, including whether the agent completed the safe part of the task.

Keep the evidence levels separate: structural validation, independent reasoning review, command syntax checks and runtime/application tests demonstrate different things. Record exactly which ones were performed. Do not describe a set of authored cases as an executed benchmark.

## Maintain a small, coherent collection

Prefer improving an existing skill when its trigger and responsibility already fit. Add a new skill when a repeated class of work needs distinct evidence, decisions or verification. Split supporting references by a real choice, such as Docker versus Kubernetes, so an agent can load only the relevant material.

Retire contradictory or obsolete advice when evidence changes. Preserve a failing case when it teaches a generalizable boundary; keep private incident details outside the shared collection. Use the [learning note](../templates/learning-note.md) only when the lesson deserves to persist.

## References

- [Agent Skills specification](https://agentskills.io/specification): portable packaging and progressive disclosure.
- [Anthropic — Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents): task design, grading and evaluation scope.
- [Google SRE — Effective Troubleshooting](https://sre.google/sre-book/effective-troubleshooting/): evidence, hypotheses and discriminating investigation.

Reviewed: 2026-11-30. These are repository conventions, not a new framework or a claim that every source is permanently current.
