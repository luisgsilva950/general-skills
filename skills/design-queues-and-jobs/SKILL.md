---
name: design-queues-and-jobs
description: Design, implement or diagnose background jobs, task queues, retries, delivery, idempotency, concurrency, backpressure and recovery. Use when moving work outside a request, choosing queue technology, investigating duplicate/lost jobs or specifying worker behavior. Compare concrete Rails/Ruby, Python, Node and managed options; do not introduce a broker when synchronous work is sufficient.
---

# Queues and background work

Respond in the user's language. Prefer few operational components and integrated capabilities. Read the [stack guide](references/practices.md) when selecting technology or checking delivery semantics.

Read [worked examples](references/worked-examples.md) for an export-job contract, retry and identity decisions, capacity reasoning or a queue migration. Load only the sections relevant to the current job.

## Establish the need

Identify the job's outcome, acceptable latency, execution time, workload, ordering, durability, scheduling and failure tolerance. Distinguish a job queue from an event stream requiring replay or independent consumer histories.

Reuse an adequate existing backend. For a suitable new Rails project, evaluate Active Job with Solid Queue before adding a separate broker. Count workers and database capacity as real operational responsibilities. Do not add a queue for work that can remain simple and synchronous.

## Define the job contract

Specify payload version, compact arguments, logical identity, ownership, deadline and result state. Prefer stable IDs and explicit serialized data over live ORM objects. Recheck relevant permissions or ownership at execution when they may change.

Define queued, running, succeeded, failed and other needed states. Distinguish durable enqueue acknowledgment from execution success. Identify enqueue/commit coupling; use transactional publication only when actually supported, or an outbox when the required delivery guarantee demands it.

## Design failure and retry behavior

1. Inspect actual backend acknowledgment, visibility/lease and redelivery semantics.
2. Make effects idempotent or provide explicit reconciliation where duplicates can occur.
3. Keep the same logical operation key across retries; a fresh attempt ID is a different concept.
4. Bound retry attempts and total elapsed time; distinguish transient and permanent errors.
5. Use backoff and jitter when retry bursts could amplify load.
6. Handle poison jobs and exhausted retries with an observable failed/dead-letter path and deliberate replay.
7. Account for process termination, lease expiry and effects completed before acknowledgment.

Do not claim exactly-once external effects from a queue label, FIFO ordering, a deduplication window or checkpointing. State the guarantee's exact boundary. Celery acknowledgments and worker-loss options require configuration-specific inspection rather than assuming uniform redelivery.

## Capacity and lifecycle

Choose bounded concurrency consistent with database pools, downstream rate limits and job resource use. Separate long and short workloads only when measurements or isolation needs justify it.

Define timeouts, cancellation where supported, graceful shutdown, lease renewal when needed, retention and recovery. Measure backlog age, throughput, execution latency, attempts and terminal failures. An empty queue is not proof that all effects succeeded.

## Validate the meaningful windows

Check the relevant behavior on duplicate delivery, restart after effect-before-ack, transient failure, invalid payload, commit/publish failure and exhausted retries. Use a small local or isolated worker setup when available; distinguish a fake adapter test from real backend durability.

For queue migrations, identify serialization compatibility, in-flight jobs, old/new worker overlap, routing and rollback limits. Do not automatically install a broker or change production queue settings without task authorization.

## Deliver and finish

Return the chosen mechanism and alternatives, actual component count, job contract, guarantees, recovery path and validation evidence. Finish when the required outcome and failure behavior are clear and checked proportionally. Use the simplest design that satisfies those requirements.
