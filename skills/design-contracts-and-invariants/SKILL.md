---
name: design-contracts-and-invariants
description: Define and review API, component, integration, data and workflow contracts using ownership, invariants, states, errors and compatibility. Use when a change crosses boundaries, modifies persisted state, introduces retries or concurrency, or needs a precise correctness model. Skip local cosmetic edits and simple definitions.
---

# Design contracts and invariants

Respond in the user's language. Build the smallest model that exposes meaningful correctness risks; inspect versions before choosing syntax.

Read [worked examples](references/worked-examples.md) when specifying a retryable command, state transitions, incomplete data, mixed-version behavior or the location that enforces an invariant.

## Frame the boundary

1. State desired outcome and existing behavior to preserve.
2. Identify callers, consumers, ownership, sources of truth and trust boundaries.
3. Define inputs, outputs, preconditions, postconditions, errors and side effects.
4. Distinguish transport shape, semantic validity and authorization. Valid JSON does not prove correct scope or business meaning.

## Define observable properties

Write a few invariants and name where each is enforced and verified. Adapt examples rather than applying them universally:

- One logical request has at most one externally visible effect within a defined deduplication scope.
- A returned resource belongs to the authenticated principal's authorized scope.
- A partial result is distinguishable from a complete one.
- Reconstructing a view does not repeat a command.
- Concurrent updates preserve a required count, balance or ownership relationship.

Document assumptions. A prompt instruction or client-controlled identifier alone does not enforce authorization or idempotency.

## Model state and time

Use a transition table or compact state machine when ordering matters. Identify actor, previous state, event, next state, durable evidence and side effects.

Examine relevant duplicates, delays, concurrent writers, stale reads, cancellation, restart, replay and expiry. Separate intention, event, acknowledgment and persisted outcome.

For retries, define logical operation identity, stable key, scope, retention and behavior for the same key with different input. Treat an external timeout as potentially unknown outcome. Apply transactions or queue guidance when the boundary requires it, without depending on another skill for basic review.

## Preserve compatibility

Identify old/new consumers, rollout order, mixed-version behavior, schema evolution and existing data. Distinguish additive shape from behaviorally breaking changes. Use staged migration when coexistence or recovery requires it.

Honor the preference for simple stacks with few components. Justify extra services, brokers, distributed transactions or event sourcing against a concrete requirement.

## Verify and deliver

Use schema checks for shape, domain checks for semantics, and concurrency/integration checks for properties crossing boundaries. Test authorization at its enforcing service when relevant. State what a mock verifies and what remains unverified.

Lead with the decision or defect. Deliver essential contracts, invariants, failure cases, enforcement locations and validation evidence or plan. Finish when valid and invalid behavior are clear without unstated assumptions; avoid expanding a bounded change into a full redesign.

Read [practices](references/practices.md) for examples and sources. Evaluation fixtures are maintenance material.
