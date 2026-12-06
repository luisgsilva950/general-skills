# Principles and sources

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed: 2026-11-30. These are original working guidelines informed by primary sources. They are not an official DHH or Sandi Metz skill, a transcription of their books, or a claim that the authors agree on every design choice. Follow the installed framework and language versions for APIs.

## What the primary sources support

### Sandi Metz: recover from a mistaken abstraction

[The Wrong Abstraction](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction), 2016-01-20, describes shared code that accumulates caller-specific branches. Metz recommends recovering the separate implementations when an abstraction no longer represents their common meaning, then using the new evidence to find a better design. The concern is a mistaken abstraction, not all reuse. When implementing a separation, preserve each caller's behavior and verify the relevant contracts.

### Sandi Metz: objects, messages, and roles

[What Does OO Afford?](https://sandimetz.com/blog/2018/21/what-does-oo-afford), 2018-02-21, explains objects that collaborate through messages and roles, with dependency injection and factories as ordinary techniques for separating creation from use. This supports examining whether a collaborator's public behavior is stable while its implementation varies. The repository adds a proportionality rule: use such techniques when the current code benefits; do not impose a container or class hierarchy everywhere.

### Sandi Metz: deliberate refactoring

The official [99 Bottles of OOP](https://sandimetz.com/99bottles) description emphasizes cost-effective maintainability, recognizing when code is sufficient, finding concepts and names, and explaining individual refactoring decisions. The official [POODR product page](https://sandimetz.com/products) includes class responsibility, interfaces, duck typing, composition, inheritance, and useful tests. These support practical design judgment rather than a ban on objects or a rule to remove all conditionals. The complete books are not reproduced here.

### DHH: integrated systems and framework conventions

[The Rails Doctrine](https://rubyonrails.org/doctrine), by David Heinemeier Hansson, favors conventions and integrated systems while explicitly allowing more than one programming paradigm. Its discussion of models, helpers, concerns, and Active Record illustrates choosing techniques for their context rather than enforcing architectural purity. Apply that perspective as a preference for using the framework's capabilities and keeping operational units few. It does not guarantee that a monolith fits every constraint.

### DHH: reducing concepts a developer must coordinate

[The One Person Framework](https://world.hey.com/dhh/the-one-person-framework-711e6318), 2021-12-16, presents Rails 7 as an integrated toolkit and discusses conceptual compression. It is historical context, not documentation for today's Rails defaults. The practical inference here is to assess the number of tools, separate systems, and decisions an implementation adds, alongside its code size.

### Rails: models can own behavior

[Active Record Basics](https://guides.rubyonrails.org/active_record_basics.html) places models, domain behavior, persistent Active Record objects, Active Model, and plain Ruby objects within Rails' model layer. That supports starting with the native model rather than assuming every business operation needs another service. Confirm behavior against the guide for the application's installed Rails version.

### Shapely: reuse an existing validation boundary

Case reviewed: 2026-12-06. [Shapely PR #2533](https://github.com/shapely/shapely/pull/2533) initially added a [coordinate-normalization helper](https://github.com/shapely/shapely/commit/d2b1af90324d1b98e3c9e1feb2a71e4852758180) that checked coordinate lengths. The [maintainer's discussion](https://github.com/shapely/shapely/issues/2440#issuecomment-6176478413) identified NumPy's existing shape validation. The [merged implementation](https://github.com/shapely/shapely/blob/ba031f999b5f1d4b10a16b874d037a1dd7bbff58/src/shapely/creation.py) instead translates a known `ValueError` in the non-indexed `linestrings` and `linearrings` calls, preserves its cause, and re-raises other failures. [LinearRing](https://github.com/shapely/shapely/blob/ba031f999b5f1d4b10a16b874d037a1dd7bbff58/src/shapely/geometry/polygon.py) defers array conversion so that failure reaches this boundary; ordinary normalization remains.

The reusable decision is to inspect who already owns the rule before adding an implementation. Two small local translation blocks can be simpler than a second dimension detector or a generic error framework. This is a responsibility comparison, not a line-count or performance claim.

The case has limits: the final message omits the original proposal's exact coordinate index, and classification depends on a NumPy message fragment. A wording change would restore the original `ValueError` rather than the dedicated exception. Prefer a structured error when available; do not make text matching a universal recommendation. Preserve independent domain checks and richer diagnostics when the actual contract requires them. Review the applicable dependency versions and propose checks for valid inputs, the known failure, and unrelated errors before recommending the same trade-off elsewhere.

## Apply the ideas without turning them into dogma

The following decisions are this repository's original synthesis and the user's explicit preference.

**Keep a clear purpose as the threshold.** Require complete clarity about the abstraction's current purpose. Do not require certainty about the future. If the purpose needs speculative scenarios to sound useful, propose a direct implementation of the current case and preserve the option to extract later.

**Optimize for understandable change.** Shorter code can hide more work. Compare what a reader must know, which callers must coordinate, how failures travel, and where a rule can be safely changed. An extra named method may improve that cost; five delegating wrappers may worsen it.

**Distinguish accidental similarity from shared policy.** Two data transformations may have the same syntax today but independent requirements. Conversely, two dissimilar implementations may enforce one policy that must never drift. Investigate meaning before deduplicating or duplicating.

**Consider the compatibility cost of a proposed removal.** A small local method is cheap to replace. A public plugin API, inherited base class, schema format, or package introduces consumers and compatibility. Demand stronger evidence as the cost of reversal increases.

**Keep correctness visible.** Simplifying a service does not mean removing its authorization checks, idempotency, transaction boundaries, cancellation handling, or validation. If one of those controls is unnecessary, demonstrate why against the actual system rather than treating it as boilerplate.

**Separate architectural concerns from physical packaging.** A monolith can contain clear domain boundaries and good objects. A distributed system can contain confusing boundaries. A folder called `services` is neither proof of a problem nor proof of a sound design.

**Use design principles as questions.** Ask whether a class has a coherent responsibility, whether a replacement honors the same contract, and whether a caller knows too much. Do not automatically translate those questions into more files, strict line limits, an interface for every class, or a factory for every constructor.

## Recognize when a layer has earned its cost

| Candidate | Useful present purpose | Insufficient reason by itself |
| --- | --- | --- |
| Domain/value object | Name and protect a meaningful invariant or behavior | Wrap every scalar to look object-oriented |
| Workflow object | Coordinate a real multi-object operation and its outcomes | Every controller action must call a service |
| Query object | Own a substantial reusable query, including its semantics | Hide each use of the ORM |
| Adapter | Isolate a concrete external protocol and normalize its contract | The vendor might change someday |
| Policy | Make actual authorization rules consistent and reviewable | Put a policy file next to every model |
| Presenter/component | Own a coherent presentation contract and repeated states | Remove a few similar tags at any cost |
| Module/concern | Group tightly related behavior with understood dependencies | Shrink the visible file while preserving tangled coupling |
| Interface/protocol | Express a meaningful current role with interchangeable implementations | Every class requires an interface |
| Separate service | Meet an actual scaling, isolation, deployment, or ownership constraint | Microservices are a mandatory sign of maturity |

These are judgment aids. A real external integration can merit an adapter even with one provider. Two implementations do not automatically justify a universal provider platform.

## Review prompts

- Can another developer describe the normal execution path and find the rule that governs it?
- Does each new name correspond to a concept in the task or a necessary technical boundary?
- Which actual caller becomes simpler, and which responsibilities move out of it?
- Will a known change in one workflow force edits or conditions in an unrelated workflow?
- Are return values, errors, state transitions, and side effects still explicit?
- Could this be an ordinary method, function, native framework feature, or small direct conditional?
- Have we added state, configuration, runtime services, packages, or public APIs without present use?
- Would retaining a small amount of duplication make the next known change more independent?
- Would that duplication instead create competing copies of one security or domain rule?

Use the relevant questions during work. Do not require a ceremony or a filled checklist for every edit.
