# Using the collection

## Complete the authorized work

Skills support analysis and implementation according to the user's request. When asked to implement, fix, create, or update, inspect the relevant evidence, make the safe changes, and run proportionate verification. Do not stop at an unapplied proposal or ask for permission already given. Preserve unrelated work; never delete files or resources, discard existing work, or run commands that risk data loss, secret exposure, or service disruption.

An explicit review-only request limits the task to review. If the user later says to apply the change, that updated scope authorizes the necessary safe implementation and verification. A skill does not override higher-priority instructions or a real read-only tool configuration.

Read [safe operations](../instructions/safe-operations.md) and configure the consuming harness's tools and credentials for the intended work. Installation and local implementation do not automatically authorize production changes, external messages, or unrelated persistent updates. Ask only for essential missing information, authorization outside the current scope, or a genuine permission limit.

## Adopt the philosophy in the right place

[AGENTS.md](../AGENTS.md) guides work in this repository for clients that recognize it. It does not change your agent's global instructions or automatically govern other projects.

When adopting the collection, incorporate the relevant parts of [engineering-principles.md](../instructions/engineering-principles.md) and the complete portable boundary from [safe-operations.md](../instructions/safe-operations.md) into the client's instruction mechanism. Preserve applicable project rules and describe its conventions. A request to install skills or update project instructions can include this setup; loading a skill alone does not authorize unrelated configuration changes.

The engineering preference can start with:

> Prefer straightforward code and some duplication over the wrong abstraction. Before introducing an abstraction or layer, identify its present purpose, the concept or boundary it represents, and the cost it removes. If the purpose is unclear, keep the implementation explicit. Use objects for coherent responsibilities and real invariants. Prefer conventions and few operational components; justify new dependencies with current requirements.

Use that passage alongside the complete portable safety boundary. Neither changes actual tool permissions, removes security requirements, or replaces understanding the system's behavior. If project instructions previously adopted the blanket read-only policy, update that copy as part of the authorized adoption work; changing this repository does not replace it.

## Make skills available to the client

The distribution unit is the complete `skills/<name>/` directory. Copying or installing a skill must preserve its relative paths and embedded safe-operations boundary. Keep installation within the requested client and environment.

Clients differ in skill discovery, recognized directories, activation commands, and metadata presentation. See the [installation commands](../README.md#install-the-skills) for common local harnesses. Do not assume cloning the repository installs the collection.

Linked skills use the contents of their checkout, so that checkout must be on a branch containing the desired policy change. Copied skills and separately adopted instructions need deliberate updates. The installer preserves existing entries rather than force-overwriting them; rerunning it alone does not refresh copies. Start a new client session after updating so the revised instructions are loaded.

`SKILL.md` follows the [Agent Skills](https://agentskills.io/specification) format. `agents/openai.yaml` provides additional metadata for compatible clients, and `evals/cases.json` is this collection's convention. Neither replaces the main procedure.

If the client can read files, an explicit request can be enough to start an implementation task:

```text
Read skills/rails-engineering/SKILL.md and fix the problem below.
Consult only the necessary references. Use the version installed in the project.

Problem: the order listing makes an extra query per order to display the customer.
Inspect the existing code, preserve filters, counts, and pagination, apply the fix,
and run the relevant safe tests. Report the changes, checks, and remaining limits.
```

For an explicitly scoped review, use a request such as:

```text
Read skills/rails-engineering/SKILL.md and review the problem below in read-only mode.
Consult only the necessary references. Use the version installed in the project.

Problem: the order listing makes an extra query per order to display the customer.
Inspect the existing code and propose a fix preserving filters, counts, and pagination.
Return proposed code and unexecuted verification steps in the response. Do not write
files, run the application or tests, apply a migration, or change data.
```

If that review is followed by “Apply the fix and run the relevant tests,” proceed under the updated scope. The earlier review-only request does not require the user to repeat the new authorization.

If the client requires installation or prior configuration, complete that setup before using the request. A skill does not supply tools that the environment lacks.

## Combine procedures around the problem

Begin with the skill matching the main task. Add another when a distinct question needs an answer; technology, semantics, and security may justify specific combinations.

| Task | Suggested combination | Question guiding the combination |
| --- | --- | --- |
| A skill works when named but rarely activates | `author-agent-skills` | Can the client distinguish the target request from a similar one using only the catalog? |
| Expose a paginated service to an MCP client | `build-mcp-server` + `design-contracts-and-invariants` | Can a caller reach page two without losing scope or guessing identifiers? |
| Reproduce a search result that changes after typing stops | `test-web-app` + `react-engineering` for a React app | Which response is visible after both requests finish? |
| Turn a design discussion into a decision record | `write-technical-docs` + `compare-technical-options` if the choice is open | Can a reader tell what was decided and what still needs evidence? |
| Build a management application from scratch | `start-simple-project` + the selected stack's skill + `write-simple-code` | What is the smallest implementation for a usable first feature? |
| Review Ruby full of flags and generic classes | `write-simple-code` + `ruby-engineering` | Do callers share one rule or merely similar code? |
| Investigate an inventory race in Rails | `design-transactions` + `rails-engineering` | Which invariant must survive two concurrent transactions? |
| Design event delivery after saving data | `design-transactions` + `design-queues-and-jobs` | How could the application recover from a commit-to-publication failure? |
| Diagnose stale results in React | `react-engineering` | Which response still belongs to the current interaction? |
| Review an application's record-changing agent design | The stack's LLM skill + `secure-application-design` | Which authorization boundaries must the proposed application enforce? |
| Create a consistent UI in Rails/Hotwire | `design-system-development` | Which tokens and component contracts fit the existing renderer? |
| Investigate a Docker or Kubernetes workload | `troubleshoot-container-workloads` + the relevant application skill | Do the metrics point to application work, resource constraints, or infrastructure? |
| Understand a regression without an established cause | `investigate-causality` + the relevant technology skill | Which observation or safe experiment distinguishes the hypotheses? |
| Learn a mechanism through worked examples and practice, or design a lesson | `interactive-lesson` | What can the learner predict or explain in a changed case? |
| Design a browser lesson, visual report, or explainer people can explore | `design-interactive-html` + `interactive-lesson` if it teaches | What can the reader change, what evidence responds, and how do they move on without hunting for Next? |

Do not load every skill for a simple change. A settled decision need not be reopened without new evidence. A local React fix does not require selecting a stack, and creating CSS tokens does not require migrating to React.

## Take an issue to review

Use the current harness and the project's existing checks. In OMP, start a new session after updating the linked checkout and use `/skill:specify-software-changes` or `/skill:deliver-software-changes`. In another client, select the corresponding package. These are two entry points, not mandatory consecutive stages.

- **The product rule is unclear.** Ask for a specification: “Work out who can reschedule a booking and when. Use the existing policy, show a boundary example and identify any unresolved decision. Answer in chat; do not implement.” Use `write-technical-docs` for a requested document and `design-contracts-and-invariants` for enforcement across technical boundaries.
- **The issue is clear.** Start with delivery: “Implement the attached issue locally, verify the acceptance criteria and leave the change ready for my review. Do not post, merge or deploy.” Provide the issue text if the client cannot access it. An earlier specification is useful input, not another approval gate.
- **The work spans sessions.** Ask to update a specific project record if needed. On resume, provide that record and the current request. The agent should reconcile them with the working copy and prior results, not replay operations or assume a former pass still applies.

The implementing agent owns integration. A reviewer can check for regressions; acceptance checks the user-visible result against the original criteria. For a browser change, `test-web-app` can exercise the actual journey. If a check is blocked, report the affected criterion and missing evidence. For a small settled edit, use the relevant engineering skill directly.

Keep the issue, code and evidence in the project. Bring a reusable lesson back through `learn-from-engineering-work` only when requested and supported by evidence. See [delivery state](harness.md#state-for-a-long-task) for a compact handoff.

## Use progressive loading

Expose names and descriptions for selection. Read the chosen skill's body, then only the references needed for the current decision. This separation keeps examples and nuance available without making every task require reading the entire collection. The [integration guide](https://agentskills.io/client-implementation/adding-skills-support) describes this model for client implementers.

In a custom harness, make file precedence and provenance explicit and enforce permissions outside the model. A skill should not become a system message merely because it exists in the repository. Content from pages, files, or tools remains subject to the environment's rules and permissions. Subagents and fallback tools must retain the same authorized scope and actual access limits; they cannot bypass a restriction that blocks the main agent.

## Preserve project compatibility

Before choosing specific APIs, inspect lockfiles, runtime/framework declarations, configuration, and existing test definitions/results. Read unfamiliar scripts and hooks before executing them. Prefer sources matching the versions in use. Confirm whether a feature is supported by the provider, exposed by the library, and enabled in the existing integration.

For an existing project, adapting a technique to its current architecture is usually a smaller decision than replacing the stack. The Rails preference applies when choosing an appropriate stack for a new project; it is not an instruction to rewrite React, Python, or other applications.

## Verify the result and learn

Use code analysis, existing evidence, and the focused tests or other safe checks needed to verify the requested change. State what changed, what actually ran, who or what produced prior execution evidence, and what remains a hypothesis. Mark checks that did not run as unexecuted and explain the concrete limitation.

When a correction reveals a reusable lesson, use `learn-from-engineering-work` to identify its scope and evidence. A configuration detail belongs to the project; an established technology rule may belong to its skill. Save a note or update instructions when that work is requested. Do not promote an isolated case into a global preference or modify unrelated persistent context.
