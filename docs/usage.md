# Using the collection

## Adopt the philosophy in the right place

[AGENTS.md](../AGENTS.md) guides work in this repository for clients that recognize it. It does not change your agent's global instructions or automatically govern other projects.

To bring the philosophy to another project, incorporate the relevant parts of [engineering-principles.md](../instructions/engineering-principles.md) into that client's instruction mechanism. Preserve existing project rules, describe its conventions, and remove guidance that does not apply.

A sufficient starting passage is:

> Prefer straightforward code and some duplication over the wrong abstraction. Before introducing an abstraction or layer, identify its present purpose, the concept or boundary it represents, and the cost it removes. If the purpose is unclear, keep the implementation explicit. Use objects for coherent responsibilities and real invariants. Prefer conventions and few operational components; justify new dependencies with current requirements.

This passage expresses an engineering preference. It does not change permissions, remove security requirements, or replace understanding the system's behavior.

## Make skills available to the client

The distribution unit is the complete `skills/<name>/` directory. Preserve its relative paths when copying or installing a skill.

Clients differ in skill discovery, recognized directories, activation commands, and metadata presentation. Use the mechanism documented for the client and version in use. Do not assume cloning the repository installs the collection.

`SKILL.md` follows the [Agent Skills](https://agentskills.io/specification) format. `agents/openai.yaml` provides additional metadata for compatible clients, and `evals/cases.json` is this collection's convention. Neither replaces the main procedure.

If the client can read files, an explicit request can be enough to start:

```text
Read skills/rails-engineering/SKILL.md and apply its procedure to the change below.
Consult only the necessary references. Use the version installed in the project.

Problem: the order listing makes an extra query per order to display the customer.
Fix the query while preserving filters, counts, and pagination; verify the result.
```

If the client requires installation or prior configuration, complete that setup before using the request. A skill does not supply tools that the environment lacks.

## Combine procedures around the problem

Begin with the skill matching the main task. Add another when a distinct question needs an answer; technology, semantics, and security may justify specific combinations.

| Task | Suggested combination | Question guiding the combination |
| --- | --- | --- |
| Build a management application from scratch | `start-simple-project` + the selected stack's skill + `write-simple-code` | What is the smallest implementation that makes the first feature usable? |
| Refactor Ruby full of flags and generic classes | `write-simple-code` + `ruby-engineering` | Do callers share one rule or merely similar code? |
| Fix an inventory race in Rails | `design-transactions` + `rails-engineering` | Which invariant must survive two concurrent transactions? |
| Deliver an event after saving data | `design-transactions` + `design-queues-and-jobs` | How can the system recover from a failure between commit and publication? |
| Fix stale results appearing in React | `react-engineering` | Which response still belongs to the current interaction? |
| Allow an agent to modify a user's records | The stack's LLM skill + `secure-application-design` | Who authorizes the action, and how is its effect bounded? |
| Create a consistent UI in Rails/Hotwire | `design-system-development` | Which tokens and component contracts fit the existing renderer? |
| Investigate a Docker or Kubernetes workload | `troubleshoot-container-workloads` + the relevant application skill | Do the metrics point to application work, resource constraints, or infrastructure? |
| Understand a regression without an established cause | `investigate-causality` + the relevant technology skill | Which experiment distinguishes the leading hypotheses? |

Do not load every skill for a simple change. A settled decision need not be reopened without new evidence. A local React fix does not require selecting a stack, and creating CSS tokens does not require migrating to React.

## Use progressive loading

Expose names and descriptions for selection. Read the chosen skill's body, then only the references needed for the current decision. This separation keeps examples and nuance available without making every task require reading the entire collection. The [integration guide](https://agentskills.io/client-implementation/adding-skills-support) describes this model for client implementers.

In a custom harness, make file precedence and provenance explicit. A skill should not become a system message merely because it exists in the repository. Content from pages, files, or tools remains subject to the environment's rules and permissions.

## Preserve project compatibility

Before applying specific APIs, inspect lockfiles, the runtime, framework, configuration, and existing tests. Prefer sources matching the versions in use. Confirm whether a feature is supported by the provider, exposed by the library, and enabled in the actual integration.

For an existing project, adapting a technique to its current architecture is usually a smaller decision than replacing the stack. The Rails preference applies when choosing an appropriate stack for a new project; it is not an instruction to rewrite React, Python, or other applications.

## Verify the result and learn

Use the appropriate evidence: code analysis, reproduction, a focused test, UI execution, or a load experiment. State what was executed and what remains a hypothesis.

When a correction reveals a reusable lesson, use `learn-from-engineering-work` to choose its scope. A configuration detail belongs to the project; an established technology rule may belong to its skill. Do not automatically promote an isolated case into a global preference.
