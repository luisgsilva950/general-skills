---
name: compare-technical-options
description: Compare libraries, architectures, protocols and implementation strategies against requirements, operating cost, compatibility, reversibility and evidence. Use for meaningful technical choices or proposals adding components. Skip syntax questions, known local fixes and reopening settled decisions without new evidence.
---

# Compare technical options

Respond in the user's language. Recommend a sufficiently simple option with explicit assumptions. For a greenfield build, combine with start-simple-project when available; this procedure focuses on the decision.

Read [worked examples](references/worked-examples.md) for stack and frontend decisions, operational component counts, abstraction trade-offs or a small decision record. Use the relevant example as a reasoning aid rather than a default architecture.

## Frame the problem

Identify outcome, existing system, workload, constraints, team familiarity and failure cost. Separate requirements from preferences and solutions embedded in the question. Use available context and ask only about uncertainties that materially change the choice.

## Apply the user's preference

Prefer integrated stacks with few operational components. For a suitable new web application, evaluate Rails with the required Active and Solid components as a strong baseline. Add a separate frontend, cache server, broker, vector database, orchestration layer or service only for a concrete need.

Treat this as a preference, not permission to rewrite an existing system or force Ruby into an unsuitable domain. Count deployable processes, databases, brokers and operational responsibilities. A database-backed queue still requires worker execution and capacity management. Do not add every framework component merely because it exists.

## Compare fairly

1. Select a small credible set, including keeping the existing solution when relevant.
2. Use the same requirements and operating assumptions for each.
3. Separate mandatory constraints from preferences.
4. Evaluate development, correctness, operations, maintenance, migration and exit cost.
5. Label documented capabilities, local measurements, estimates and assumptions.
6. Verify mutable claims with version-matched primary documentation.

Prefer a qualitative matrix unless meaningful measurements and agreed weights justify scoring. Do not invent precision or equate popularity with fit. External benchmarks need workload and environment qualifications.

## Reduce important uncertainty

Identify questions that could reverse the decision and the smallest source check or experiment that answers them. Avoid complete competing prototypes when a narrow compatibility or workload test suffices.

Apply first-principles questions to inherited constraints, inversion to important failure cases, and system-level reasoning to downstream consequences. Use only relevant lenses.

## Choose and continue

Recommend an alternative, explain accepted trade-offs and identify conditions favoring another choice. Match analysis depth to impact and reversibility.

If implementation is authorized, continue to the concrete requested outcome; a comparison alone does not complete a build request. Do not mutate unrelated systems or automatically publish or send messages.

## Output and stopping condition

Lead with the recommendation, followed by comparison, assumptions, risks and verification or revisit condition. Write an ADR when useful or requested. Finish once the choice is defensible or the decision-blocking uncertainty is explicit; stop optional research that cannot change the result.

Read [practices](references/practices.md) for the decision record and sources.
