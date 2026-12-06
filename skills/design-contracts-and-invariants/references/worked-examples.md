# Worked contracts and invariants

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed 2026-11-30. These are original examples of reasoning about boundaries. They do not claim an implementation was executed or a universal schema is appropriate.

## Contents

- [Use a short contract before a framework](#use-a-short-contract-before-a-framework)
- [Keep transport, meaning and permission distinct](#keep-transport-meaning-and-permission-distinct)
- [Make a retryable command precise](#make-a-retryable-command-precise)
- [Model only the states that change behavior](#model-only-the-states-that-change-behavior)
- [Distinguish a complete result from a partial one](#distinguish-a-complete-result-from-a-partial-one)
- [Change a contract without surprising old consumers](#change-a-contract-without-surprising-old-consumers)
- [Put enforcement where the property lives](#put-enforcement-where-the-property-lives)

## Use a short contract before a framework

For a small change, a few sentences may suffice:

```text
Command: publish the authenticated author's draft.
Precondition: this author may publish this draft in its current state.
Postcondition: one durable publication exists for that draft version.
Failure: unauthorized, stale version, invalid content, or unavailable storage.
Repeat behavior: the same publication identity returns the existing result.
Boundary: content and publication rows commit together; external notifications follow.
```

Only expand the record when a concrete ambiguity would change implementation. A contract is an explanation of observable behavior, not a demand for an interface hierarchy, a schema registry or a new repository layer.

## Keep transport, meaning and permission distinct

Suppose an API accepts:

```json
{"invoice_id":"9a8e7f", "amount_minor":4500, "currency":"BRL"}
```

Three separate questions exist:

| Question | Relevant enforcement | Counterexample |
| --- | --- | --- |
| Does the input have the expected representation? | Request parser/schema/type boundary | `amount_minor` is a string where an integer is required |
| Does it make sense for this operation? | Domain rule and relevant stored state | Currency differs from the invoice, or amount exceeds the allowed balance |
| May this caller perform it? | Server-side authorization using trusted context | A syntactically valid invoice ID belongs to another account |

A typed request object can improve the first boundary without proving either of the others. Hiding an action in the UI does not enforce the server boundary. Choose a cohesive domain object when it centralizes an actual invariant, such as amounts with an explicit currency; a passive class that only renames a hash may provide no useful boundary.

Represent money in units and precision appropriate to the domain, and make rounding rules explicit where relevant. Do not infer units from a generic field named `amount`. Do not let a client-supplied tenant ID replace server-side scope resolution.

## Make a retryable command precise

For a command with an external effect, answer these questions before implementing retries:

1. **Identity:** what durable value identifies the user's logical intent across attempts?
2. **Scope:** is the key unique per account, operation type or another boundary?
3. **Equivalent input:** what fields must match a repeated command, and how is equivalence determined?
4. **Retention:** how long is replay recognized, and what happens after that window?
5. **Concurrency:** what happens when two attempts with the same identity arrive together?
6. **Unknown outcome:** how is success discovered if the external service acted but the response was lost?

An original contract example:

| Existing key | New input | Result |
| --- | --- | --- |
| Absent | Valid intent | Claim the logical operation and proceed |
| Present, same intent, complete | Equivalent input | Return the persisted result |
| Present, same intent, in progress | Equivalent input | Return a stable pending result or wait within a defined bound |
| Present, different intent | Changed recipient or amount | Reject a conflicting reuse of the key |
| Present, unknown external outcome | Equivalent input | Reconcile before treating a new call as a new operation |

Persisting a key before an HTTP call does not alone make the external effect atomic with the database. Define the provider's idempotency or reconciliation contract and the recovery path. The identity-and-intent distinction is supported by [AWS's idempotent API guidance](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/); this table is an application design example rather than a claim about a specific provider.

## Model only the states that change behavior

For a report export, a short transition table may reveal a missing recovery path more clearly than a general state-machine library:

| State | Event | Next state | Durable evidence or rule |
| --- | --- | --- | --- |
| Pending | Worker claims work | Running | Claim owner and expiry if recovery requires a lease |
| Running | Artifact stored successfully | Complete | Stable artifact reference and completion time |
| Running | Retriable failure | Pending or retryable failure | Attempt evidence and retry schedule, according to the chosen backend |
| Running | Permanent failure | Failed | Safe diagnostic category and user-visible outcome |
| Running | Worker disappears | Recoverable pending or reconciliation | Expired claim plus knowledge of whether an external effect may exist |
| Complete | Page reload or repeated status request | Complete | Read the existing result; do not rerun the command |

Cancellation needs an additional state only if its semantics affect behavior. Specify whether it prevents starting work, stops between batches or merely suppresses delivery after an already-started operation. A UI label cannot cancel a provider request already accepted elsewhere.

For a streamed-interface design, persist authoritative results separately from transient chunks in the authorized implementation. A refreshed view should reconstruct the current state and available actions without re-executing a payment, export or tool call merely because the component renders again.

## Distinguish a complete result from a partial one

Assume a report combines orders from several pages of an upstream API. An empty `items` array is ambiguous unless the result contract distinguishes absence, incomplete retrieval and failure.

An illustrative shape might include `items`, `scope`, `coverage`, `next_cursor` and `warnings`. Use only fields the consumer needs; do not invent a universal envelope for every endpoint.

Specify:

- Which account, filters and time interval the result covers.
- Whether an interval endpoint is inclusive, and which timezone applies where dates matter.
- Whether pages form a consistent snapshot or may reflect concurrent changes.
- Whether totals describe retrieved rows or the complete requested population.
- Which units, grain and key uniqueness a consumer may rely on when joining data.

A result that contains no matching rows after complete retrieval is different from a failed request that returned no rows. Inspect existing evidence for both paths and run focused checks when implementing the change; state any missing runtime evidence. Do not present a partial count as a complete business metric merely because the JSON is valid.

## Change a contract without surprising old consumers

An added enum value can be behaviorally breaking when an old consumer treats the enum as exhaustive. An added optional field can also change behavior if old code serializes and signs the full payload. Assess actual consumers instead of assuming all additive changes are safe.

For a persisted job payload, examine old queued jobs and mixed worker versions. If a field must become required, define the compatibility window, default/translation behavior and retirement condition. Use a version field only when it resolves a real coexistence problem.

For a database migration, distinguish application rollback from data reversibility. A lossy transformation may need forward repair or restore from a known backup; a reversible migration method name does not establish that discarded data can be reconstructed.

## Put enforcement where the property lives

| Invariant | Enforcement to consider | Useful evidence |
| --- | --- | --- |
| One record per scoped business key | Database uniqueness plus defined conflict behavior | Two independent writers competing for the same key |
| Caller may access only authorized records | Authorization at the service boundary | A valid identifier outside the caller's scope |
| A command cannot repeat its effect on replay | Stable identity at the effect boundary | Duplicate and concurrent attempts, including response loss |
| A domain value remains valid after construction | Small cohesive object or functions with a clear boundary | Invalid construction and observable operations |
| UI reconstruction is observational | Separate command handling from state rendering | Reload and repeated render without another command |

Use [PostgreSQL isolation documentation](https://www.postgresql.org/docs/current/transaction-iso.html) for database-specific concurrency behavior. Present consequential boundary decisions in the response using the lightweight context-and-consequences approach in [Michael Nygard's ADR article](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions). Neither reference requires a new architectural layer.
