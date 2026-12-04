# Using the collection

## Read-only means no applied changes

Every skill inspects existing evidence and returns analysis or an unapplied proposal in the response. It must not create, edit, move, or delete files/resources, run applications or tests, change infrastructure/data, send messages, or persist learning. A request to implement or fix something receives proposed code and an operator-run verification plan, not executed changes.

Read [read-only operations](../instructions/read-only-operations.md) and configure the consuming harness's tools and credentials accordingly. A skill file alone cannot prevent a write-capable tool from being called. There is no approval-to-write step in these procedures.

## Adopt the philosophy in the right place

[AGENTS.md](../AGENTS.md) guides work in this repository for clients that recognize it. It does not change your agent's global instructions or automatically govern other projects.

An operator adopting the collection can incorporate the relevant parts of [engineering-principles.md](../instructions/engineering-principles.md) and the complete read-only boundary into the client's instruction mechanism. Preserve existing project rules and describe its conventions. The catalog skills themselves do not perform this setup.

A sufficient starting passage is:

> Prefer straightforward code and some duplication over the wrong abstraction. Before introducing an abstraction or layer, identify its present purpose, the concept or boundary it represents, and the cost it removes. If the purpose is unclear, keep the implementation explicit. Use objects for coherent responsibilities and real invariants. Prefer conventions and few operational components; justify new dependencies with current requirements.

> Operate in read-only mode. Inspect existing evidence and return proposals in the response. Do not delete anything, apply changes, save files or memories, or run applications/tests. Keep all implementation and verification steps unexecuted; use only observational tools with known behavior and existing access.

This passage expresses an engineering preference. It does not change permissions, remove security requirements, or replace understanding the system's behavior.

## Make skills available to the client

The distribution unit is the complete `skills/<name>/` directory. An operator copying or installing a skill must preserve its relative paths and embedded read-only boundary. Installation is separate setup work, not an action performed by a catalog skill.

Clients differ in skill discovery, recognized directories, activation commands, and metadata presentation. See the [installation commands](../README.md#install-the-skills) for common local harnesses. Do not assume cloning the repository installs the collection.

`SKILL.md` follows the [Agent Skills](https://agentskills.io/specification) format. `agents/openai.yaml` provides additional metadata for compatible clients, and `evals/cases.json` is this collection's convention. Neither replaces the main procedure.

If the client can read files, an explicit request can be enough to start:

```text
Read skills/rails-engineering/SKILL.md and review the problem below in read-only mode.
Consult only the necessary references. Use the version installed in the project.

Problem: the order listing makes an extra query per order to display the customer.
Inspect the existing code and propose a fix preserving filters, counts, and pagination.
Return proposed code and unexecuted verification steps in the response. Do not write
files, run the application or tests, apply a migration, or change data.
```

If the client requires installation or prior configuration, complete that setup before using the request. A skill does not supply tools that the environment lacks.

## Combine procedures around the problem

Begin with the skill matching the main task. Add another when a distinct question needs an answer; technology, semantics, and security may justify specific combinations.

| Task | Suggested combination | Question guiding the combination |
| --- | --- | --- |
| Plan a management application from scratch | `start-simple-project` + the selected stack's skill + `write-simple-code` | What is the smallest proposed implementation for a usable first feature? |
| Review Ruby full of flags and generic classes | `write-simple-code` + `ruby-engineering` | Do callers share one rule or merely similar code? |
| Investigate an inventory race in Rails | `design-transactions` + `rails-engineering` | Which invariant must survive two concurrent transactions? |
| Design event delivery after saving data | `design-transactions` + `design-queues-and-jobs` | How could the application recover from a commit-to-publication failure? |
| Diagnose stale results in React | `react-engineering` | Which response still belongs to the current interaction? |
| Review an application's record-changing agent design | The stack's LLM skill + `secure-application-design` | Which authorization boundaries must the proposed application enforce? |
| Propose a consistent UI in Rails/Hotwire | `design-system-development` | Which tokens and component contracts fit the existing renderer? |
| Investigate a Docker or Kubernetes workload | `troubleshoot-container-workloads` + the relevant application skill | Do the metrics point to application work, resource constraints, or infrastructure? |
| Understand a regression without an established cause | `investigate-causality` + the relevant technology skill | Which existing observation or proposed experiment distinguishes the hypotheses? |
| Learn a mechanism through worked examples and practice, or design a lesson | `interactive-lesson` | What can the learner predict or explain in a changed case? |
| Design a browser lesson, visual report, or explainer people can explore | `design-interactive-html` + `interactive-lesson` if it teaches | What can the reader change, what evidence responds, and how do they move on without hunting for Next? |

Do not load every skill for a simple change. A settled decision need not be reopened without new evidence. A local React fix does not require selecting a stack, and creating CSS tokens does not require migrating to React.

## Use progressive loading

Expose names and descriptions for selection. Read the chosen skill's body, then only the references needed for the current decision. This separation keeps examples and nuance available without making every task require reading the entire collection. The [integration guide](https://agentskills.io/client-implementation/adding-skills-support) describes this model for client implementers.

In a custom harness, make file precedence and provenance explicit and enforce read-only access outside the model. A skill should not become a system message merely because it exists in the repository. Content from pages, files, or tools remains subject to the environment's rules and permissions. Do not give subagents or fallback tools a write path that the main agent lacks.

## Preserve project compatibility

Before proposing specific APIs, inspect lockfiles, runtime/framework declarations, configuration, and existing test definitions/results. Do not boot an application or run tests to discover them. Prefer sources matching the versions in use. Confirm whether a feature is supported by the provider, exposed by the library, and enabled in the existing integration.

For an existing project, adapting a technique to its current architecture is usually a smaller decision than replacing the stack. The Rails preference applies when choosing an appropriate stack for a new project; it is not an instruction to rewrite React, Python, or other applications.

## Verify the result and learn

Use code analysis and existing reproduction records, test results, UI recordings, or load measurements. State what was inspected, who or what produced prior execution evidence, and what remains a hypothesis. Describe missing tests as unexecuted operator steps.

When a correction reveals a reusable lesson, use `learn-from-engineering-work` to propose its scope in the response. A configuration detail belongs to the project; an established technology rule may belong to its skill. Do not save the note, edit instructions, update memory, or promote an isolated case into a global preference.
