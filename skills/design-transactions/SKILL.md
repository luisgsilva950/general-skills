---
name: design-transactions
description: Design and diagnose transaction boundaries, isolation, concurrent updates, locking, savepoints, after-commit actions and consistency across databases and external effects. Use for data-integrity races, atomic changes, transaction bugs or architecture involving commit and side effects. Map concepts to the actual Rails/Ruby, Python or Node stack; skip unrelated SQL tuning and simple definitions.
---

# Transactions and consistency

Respond in the user's language. Start from the invariant and the actual transactional resource. Prefer the smallest sufficient mechanism; use the [stack guide](references/practices.md) for concrete technologies and sources.

Read [worked examples](references/worked-examples.md) when choosing conditional updates versus locks, reviewing commit/publish gaps, or designing a small durable-intent implementation. The examples state their assumptions and are not production-ready templates.

## Identify the boundary

1. Inspect database, ORM/driver versions, connection routing and isolation.
2. State the property that must hold under concurrent execution.
3. List reads, writes, commits, acknowledgments and external effects in order.
4. Identify which operations share the same database transaction and connection.
5. Locate autocommit, nested blocks, savepoints, exception handling and commit callbacks.

A transaction around application code does not automatically include another connection, database, queue, HTTP service, filesystem or email. A rollback also need not restore mutated in-memory objects.

## Select concurrency control

Use database constraints for properties the database can enforce. A pre-insert application check alone does not exclude a concurrent writer.

Evaluate atomic conditional updates, optimistic version checks, row locks, or stronger isolation against the specific invariant and workload. Do not prescribe serializable isolation or locks universally.

Keep transaction lifetime bounded and avoid unnecessary remote waits while holding locks. Use consistent lock ordering when appropriate. Understand the real isolation level; atomicity alone does not imply every concurrent anomaly is prevented.

Classify errors before retrying. Retry the appropriate complete transactional unit for retryable conflicts, with bounded attempts and preserved logical identity. Do not swallow database errors and continue using a failed transaction. Verify ORM-specific rollback and savepoint semantics.

## Handle effects and publishing

Separate committed business data from the external effect's outcome. Post-commit hooks can prevent a worker observing uncommitted data; by themselves they do not eliminate a crash between commit and publishing.

If losing publication is unacceptable, evaluate a transactional outbox or enqueue inside the exact same supported transaction. Verify the adapter, database and connection configuration before claiming atomic enqueue. A shared database product or host alone is insufficient evidence.

Make the dispatcher and consumer tolerate duplicates as required. Treat an external timeout as an unknown outcome until idempotency or reconciliation establishes the result.

Use compensation or explicit recovery for multi-resource effects when needed. Avoid introducing distributed transactions, sagas or services if a local transaction and simpler recovery satisfy the requirement.

## Verify the invariant

Use relevant concurrent schedules, rollback paths, constraint conflicts, restart windows and existing records. A sequential happy-path test does not establish race safety. Use isolated test data and the intended database engine when semantics matter.

Exercise commit-dependent behavior with tests that actually cross a commit boundary; transaction-wrapped test fixtures can conceal that behavior. State whether evidence is static, simulated or executed against the relevant database.

## Deliver and stop

Return the invariant, transaction boundary, stack-specific mechanism, failure/retry semantics and meaningful validation. Explain remaining cross-resource gaps. Finish after the relevant property is demonstrated or the exact missing evidence is bounded.

Do not execute a production mutation merely because a design includes SQL. Continue within authorization already provided, and prepare concrete migration or validation artifacts when execution is outside scope.
