# Worked technical decisions

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed 2026-11-30. Original comparison examples reflecting the preference for simple integrated stacks. They are conditional recommendations, not benchmarks or claims that one stack universally wins.

## Contents

- [Choose a stack for a small product](#choose-a-stack-for-a-small-product)
- [Count responsibilities rather than package names](#count-responsibilities-rather-than-package-names)
- [Decide whether a separate frontend is justified](#decide-whether-a-separate-frontend-is-justified)
- [Evaluate an abstraction as a technical option](#evaluate-an-abstraction-as-a-technical-option)
- [Use an experiment that could change the answer](#use-an-experiment-that-could-change-the-answer)
- [Record a decision with a revisit condition](#record-a-decision-with-a-revisit-condition)

## Choose a stack for a small product

Hypothetical requirement: a small team needs authenticated CRUD, forms, a dashboard, attachments and occasional exports. There is no demonstrated need for offline editing, separate mobile APIs, very high independent subsystem scale or specialized numerical processing.

Start by evaluating a conventional Rails application with the capabilities actually needed. Keep application and database responsibility clear; add a background worker when exports require it. This matches the user's preference, but hosting constraints, team familiarity and product requirements can change the decision.

| Option | Why consider it here? | Additional responsibilities or uncertainty | A concrete reason it could win |
| --- | --- | --- | --- |
| Rails with server-rendered views/Hotwire and required Active/Solid components | Cohesive conventions and the user's preferred integrated baseline | Database, deployment, any required worker and external storage still need operation | The product is primarily data, forms and ordinary web interactions |
| Django with its integrated application facilities | Familiar integrated option for a Python-oriented team | Background execution requires a verified backend/runtime where needed | Python libraries or existing team practices materially reduce delivery cost |
| Existing React frontend with the current backend | Avoids unnecessary migration in an established product | Frontend/backend contracts and delivery remain separate concerns | Current product behavior depends on substantial client-side state already implemented well |
| New React application plus a separate API | Supports an independently required frontend boundary | Two application surfaces, authentication contracts and deployment coordination | Offline behavior, a complex editor or independent consumers justify the boundary |
| A small Python API using an established framework and data layer | Appropriate when the deliverable is principally an API or Python computation | More choices may need explicit integration than in a full application framework | A narrow API or Python ecosystem requirement is central to the product |

This is a comparison template, not an instruction to introduce all these options into one project. Verify specific framework features, supported versions and deployment limits before making a final recommendation.

If the app already uses a workable stack, include **keep the existing stack** as an explicit alternative. A preference for Rails does not justify rewriting a healthy application without a concrete return.

## Count responsibilities rather than package names

One language does not mean one deployable process. One database product can serve several separate databases or pools. A managed service removes some operations but leaves configuration, access, cost and failure handling.

For each serious option, make a small inventory:

| Responsibility | Questions |
| --- | --- |
| Web runtime | How is it deployed, restarted and observed? |
| Database | Who manages backups, restores, migrations and capacity? |
| Background execution | What runs jobs, schedules work and recovers failed attempts? |
| Cache or broker | Is it already present, and which requirement makes it necessary? |
| Object storage | Which files require it, and what are their lifecycle and access rules? |
| External providers | What do authentication, rate limits and unknown outcomes require? |

Do not install Solid Cache, Solid Cable or a queue solely because the names belong to a cohesive stack. Add each component when its feature is required. Conversely, do not erase needed durability, authorization or recovery merely to claim fewer components.

For jobs, [Active Job documentation](https://guides.rubyonrails.org/active_job_basics.html) and the [Solid Queue implementation guide](https://github.com/rails/solid_queue) provide the concrete backend and runtime details. Compare those with the installed version rather than relying on a framework slogan.

## Decide whether a separate frontend is justified

Name the interaction that would become materially better or simpler with a separate client application. "Modern UI" and "the design looks like Stripe" are visual intentions, not sufficient architecture requirements.

For forms, navigation, filtering and ordinary server-backed state, first evaluate what the existing renderer and small targeted JavaScript can do. For a canvas editor, offline document interaction or deeply coordinated local state, examine the real client behavior and persistence boundary.

A useful focused experiment is one representative screen containing the hardest interaction. Evaluate keyboard behavior, latency, state ownership, optimistic updates if required, and recovery from errors. A landing-page mockup cannot establish that a separate frontend solves a complex editing requirement.

Keep design tokens, accessible component contracts and visual quality independent of the framework choice wherever possible. Choosing an attractive reference does not require adopting the technology used by that company.

## Evaluate an abstraction as a technical option

Treat **keep direct code**, **duplicate the distinct rules**, **extract a helper**, and **introduce an object or boundary** as real alternatives. A smaller line count is only one minor property.

| Question | Evidence favoring extraction | Evidence favoring direct code or duplication |
| --- | --- | --- |
| What concept does it represent? | A domain term or operation with a precise contract | A name such as `Manager`, `Processor` or `CommonService` without a clear responsibility |
| Why must the call sites change together? | They implement the same business rule | They only share today's syntax but have different reasons to change |
| What does it hide? | A meaningful invariant, resource lifecycle or external protocol | Ordinary control flow that callers now need to chase through layers |
| Does the interface clarify callers? | Callers express intent with fewer incidental details | Callers must choose several mode flags and know internal sequencing |
| What costs become smaller now? | A demonstrated inconsistency or coupling is removed | The benefit depends on hypothetical future implementations |
| Can behavior be verified naturally? | Tests assert its public contract | Tests mainly mock its internal delegation chain |

For example, two pricing rules with different rounding and eligibility should not automatically become `calculate(kind:, round:, legacy:, ...)`. Keeping the small implementations separate may preserve their meanings. A `Money` or `DateRange` value object can be justified earlier if it protects a real invariant and makes callers clearer, even before multiple call sites exist.

Do not turn "wait for evidence" into a rigid rule that every abstraction needs exactly three repetitions. The purpose must be clear now; repetition count alone does not establish or disprove that purpose. Apply the companion `write-simple-code` skill when a code design decision needs deeper treatment.

## Use an experiment that could change the answer

Identify the most consequential unknown, inspect existing evidence, then choose the smallest check that could resolve it. Run it when safe and within the requested scope, or specify the missing evidence for a comparison-only request. These are possible experiment designs to adapt:

- **Database choice:** exercise the query, concurrency property or deployment constraint that could rule out the simpler option.
- **Queue choice:** inspect restart recovery and transaction publication behavior, not only enqueue throughput.
- **Frontend choice:** build the interaction whose state requirements drive the decision.
- **LLM orchestration:** demonstrate the persistence, branching or recovery behavior the direct API call cannot adequately express.
- **Abstraction choice:** implement one representative caller and a materially different case, then examine whether the interface preserves their meanings.

Before running an experiment, state what result would favor each option. Otherwise a prototype can become a demonstration designed to justify a choice already made. Avoid building complete competing systems when a focused source check or vertical slice answers the question.

Use numerical scoring only when measurements and agreed weights mean something. A table that scores maintainability as 8.7 versus 8.3 without a defensible model adds apparent precision, not evidence.

## Record a decision with a revisit condition

An appropriately short decision record could say:

```text
Context: authenticated CRUD product with forms, attachments and occasional exports.
Decision: one Rails application; enable only the capabilities required by the first slice.
Reason: fits current behavior and team context with few distinct operational systems.
Accepted cost: web and job load need database capacity and separate worker execution.
Alternatives: existing stack, Django, or separate client/API if concrete constraints favor them.
Evidence: specific version and hosting checks; list only experiments actually performed.
Revisit: a demonstrated interaction, workload or integration exceeds this design's boundary.
```

Use [Michael Nygard's ADR guidance](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) for consequential decisions. A one-line local refactor does not need a new document. For an implementation request, complete the concrete first slice and relevant verification. Save the decision record when requested or useful to that work without asking for authorization already supplied.
