# Worked queue decisions

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed 2026-11-30. Original scenarios for choosing and reviewing background work. Configuration and API details must match the installed backend. These examples were not executed against a live queue.

## Contents

- [Choose the smallest adequate mechanism](#choose-the-smallest-adequate-mechanism)
- [Specify an export job](#specify-an-export-job)
- [Separate operation identity from attempt identity](#separate-operation-identity-from-attempt-identity)
- [Make retries a bounded recovery policy](#make-retries-a-bounded-recovery-policy)
- [Estimate capacity without promising throughput](#estimate-capacity-without-promising-throughput)
- [Review migration and recovery](#review-migration-and-recovery)

## Choose the smallest adequate mechanism

Start with the requested outcome, not a broker name.

| Situation | Initial choice to evaluate | Evidence that would change the choice |
| --- | --- | --- |
| A bounded, fast database update within an HTTP request | Synchronous application code | Measured latency, unreliable dependency, or a requirement for delayed execution |
| A suitable Rails application needs durable exports or notifications | Active Job and Solid Queue using the existing operational environment | Required features, measured contention or existing broker operations favor another supported backend |
| A Rails application already runs Sidekiq reliably | Keep Sidekiq unless there is a concrete migration benefit | Meaningful operational simplification or requirements its current setup cannot meet |
| A Django application needs background work | Existing Celery, or the version's Tasks API with a verified production backend | Backend maturity, transaction behavior, scheduling and runtime needs |
| A Python API needs best-effort post-response cleanup | Existing in-process background facility if losing the work is acceptable | Restart-resistant delivery or work too heavy for the web runtime |
| A Node application already operates Redis and needs a durable worker queue | BullMQ, after inspecting job and worker semantics | Required guarantees or deployment constraints favor another service |
| Several consumers need independent retained histories and replay | Evaluate an event log such as Kafka as a separate requirement | A single task consumer and no replay need favor a simpler job queue |

For Rails, [Solid Queue](https://github.com/rails/solid_queue) provides a database-backed Active Job backend, but worker processes, database connections and scheduled work still have owners. Count them in the design. Queue tables in a separate database do not inherit the business transaction.

For Django 6.0, the [Tasks framework](https://docs.djangoproject.com/en/6.0/topics/tasks/) defines a task API; its built-in development/testing backends do not replace a production worker system. Do not claim `task.enqueue()` proves durable asynchronous execution without inspecting the configured backend.

## Specify an export job

Assume a user requests an authorized dataset export that may take longer than an HTTP request. Start with a small persistent export record and one job; do not introduce a general workflow engine by default.

| Contract element | Example decision |
| --- | --- |
| Requested outcome | One completed export artifact for this export record |
| Payload | Export ID and a small schema version where compatibility needs it |
| Source of truth | The export row records owner, request scope and lifecycle |
| Data time | Explicitly choose request-time snapshot or execution-time data |
| Ownership | Resolve tenant and authorization from trusted records; define behavior if access is revoked |
| Identity | Export ID identifies the operation; an attempt ID identifies one execution |
| Completion | Persist an artifact reference and completed state only after the storage operation succeeds |
| Failure | Distinguish transient infrastructure failure, invalid request and permanent access loss |
| Cancellation | Define whether it is checked before work, between batches or cannot stop an in-flight provider call |
| Retention | Bound artifact and diagnostic retention to actual product needs |

The web action can create an export and show its persisted status. The worker builds the artifact, then records completion. The status page observes that state; rendering the page must not schedule another export.

When a storage upload completes but the worker loses its response, decide whether a deterministic storage key, provider conditional operation or reconciliation can identify the existing artifact. An `if completed?` check at the start does not prevent two workers from simultaneously doing work before either marks completion. Choose a claim/lease, an idempotent destination or another mechanism for the particular outcome.

Avoid holding a database row lock during a long export. A durable claim can protect the short state transition, with a recovery rule if the worker disappears. Do not create a custom claim framework if the existing backend or application lifecycle already provides an adequate boundary.

## Separate operation identity from attempt identity

For operation `export/483`, retry attempts might be `a1`, `a2` and `a3`. Logs need both identities: the operation groups the user's intent, and the attempt explains execution history. A random new operation key on every retry cannot deduplicate the original request.

For an external payment-like operation, defining the key also requires a payload contract. Reusing `operation_key` with a different amount or recipient must cause a conflict or follow another explicitly defined behavior. Scope and retention matter: a provider's finite deduplication window cannot establish permanent business uniqueness. See [AWS idempotent API design](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).

Schematic application effect sequence to adapt to the actual backend and authorized task:

```text
load durable operation and trusted context
stop if the required result is already established
obtain or verify execution ownership if concurrent work is unsafe
perform the effect with the stable operation key when supported
persist the observed result
acknowledge the job
```

This sequence is a review aid, not executable pseudocode for every backend. Each gap needs an explicit answer: a worker may disappear between the effect and result persistence, or between persistence and acknowledgment. If the external service cannot deduplicate or expose a queryable result, the design may need reconciliation or acceptance of duplicate risk. Do not advertise exactly-once effects based only on queue ordering.

## Make retries a bounded recovery policy

| Failure | Typical decision | Detail to establish |
| --- | --- | --- |
| Temporary network connection failure before a request was sent | Retry when the operation is safe | Client evidence about whether anything was transmitted |
| Timeout after an external request may have arrived | Reconcile or retry with effective idempotency | Unknown result is not equivalent to rejection |
| Rate limiting | Respect the provider's retry guidance within the operation deadline | Concurrency and total budget across workers |
| Invalid input or revoked access | Record a terminal failure | Do not keep retrying unchanged invalid intent |
| Worker loss | Recover according to backend configuration and operation semantics | Ack timing, lease expiry and safe repeated effects |
| Repeated code exception for one payload | Surface a failed/poison job | Diagnostic data and deliberate replay after the fix |

Choose finite attempts, a total deadline and a retry owner. Layering several independent retry loops can multiply attempts. If a client permits three total attempts per execution and the job permits five total executions, the downstream may see fifteen calls, before considering redelivery. Use the actual configuration rather than treating those illustrative numbers as defaults.

Backoff and jitter can reduce synchronized retry pressure; they cannot repair a permanent validation error or increase downstream capacity. The [AWS retry guidance](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) explains why timeouts, retry safety and load need one coherent policy.

For [Celery](https://docs.celeryq.dev/en/stable/userguide/tasks.html), inspect acknowledgment timing and worker-loss settings: enabling late acknowledgment alone is not a universal redelivery guarantee for every child termination. For [BullMQ](https://docs.bullmq.io/guide/retrying-failing-jobs), inspect attempts/backoff and failure retention. For [Sidekiq](https://github.com/sidekiq/sidekiq/wiki/Best-Practices), keep serialized arguments small and design safe repeated execution. Avoid transplanting one backend's defaults to another.

## Estimate capacity without promising throughput

Use a simple first approximation to identify the experiment. If representative jobs occupy a worker for a mean of two seconds, eight continuously busy worker slots suggest an idealized ceiling around four jobs per second. At an arrival rate of three jobs per second, there is little room for long tails, retries or burst load. This is arithmetic under stated assumptions, not a measured benchmark or capacity promise.

Check the bottleneck before increasing concurrency:

- If jobs wait for database connections, more workers can increase waiting.
- If jobs saturate a downstream quota, more concurrency can produce retries and grow the backlog.
- If a few long jobs delay urgent short jobs, evaluate routing or separate worker capacity for those workloads.
- If CPU is saturated, async syntax alone does not create CPU capacity.

Observe oldest job age alongside queue length. Ten long-running jobs and ten tiny jobs imply different delays. Compare arrival rate, completion rate, execution time, retries and resource saturation over the same interval. Apply only the tuning needed for the requested service behavior and environment. A local code change does not authorize changing live worker counts.

## Review migration and recovery

Before changing backends, identify queued and scheduled jobs, serialized class names, payload versions, retries in flight and workers running old code. Define whether the old queue drains, is transformed or remains serviced during transition. Do not let both consumers execute the same logical work without a duplicate policy.

Focused validation can include one realistic job, a controlled worker-loss window, recovery, and observation of the business result, plus duplicate-delivery and exhausted-retry cases where relevant. Run appropriate cases with controlled effects in the authorized test environment after checking that setup and cleanup preserve existing data. Do not consume or replay live work outside the requested scope. A fake-adapter assertion establishes a call or payload contract; it does not establish persistence across a process crash.

Report what tests actually observed and what remains unexecuted, then stop once the requested change and meaningful verification are complete. Adding a broker, dashboard, event bus or distributed scheduler is not evidence that the original delivery problem is solved.
