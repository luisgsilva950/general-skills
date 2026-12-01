---
name: postgres-engineering
description: Design, diagnose, and review PostgreSQL schemas, SQL, indexes, transactions, migrations, query plans, locks, and connection behavior. Use for PostgreSQL correctness, performance, concurrency, or compatibility work. Exclude other database dialects and application-only changes with no database question. Establish server version, workload, driver, and pooling before prescribing changes.
---

# PostgreSQL Engineering

Connect database changes to a workload, invariant, and observable result.
Respond in the user's language and preserve existing application contracts.
Apply only the parts of this procedure relevant to the task.

## Establish the environment

1. Identify the major version from configuration or authorized read-only inspection.
2. Identify driver/ORM versions, migration tooling, replicas, and pooling mode.
3. Read schema, indexes, constraints, actual SQL, and representative parameters.
4. Establish data volume, distribution, concurrency, and the user-visible objective.
5. Distinguish local development, disposable reproduction, staging, and production.
6. Consult version-matched primary documentation before using an unfamiliar feature.
7. Use current documentation as a reference, not as permission to upgrade the server.

Read [practices](references/practices.md) for decisions and verified source links.
Apply vendor-specific advice only when hosting and authorization assumptions match.

## Define the problem and invariants

- Separate wrong results, slow execution, lock waits, pool waits, and application costs.
- Identify required uniqueness, relationships, ordering, visibility, and atomicity.
- Record behavior that must remain compatible during a change.
- Choose a representative operation rather than optimizing an invented workload.
- Define a success metric and correctness check before changing the system.

## Collect evidence within the task's authority

1. Inspect available query plans, metrics, logs, schema, and statistics.
2. Use plain EXPLAIN when executing the query is unnecessary or outside scope.
3. Remember that EXPLAIN ANALYZE executes its statement, including writes/function effects.
4. Use an authorized environment for execution measurements, especially mutating statements.
5. Do not assume ROLLBACK reverses sequence changes or external effects of functions.
6. Bound expensive diagnostic work appropriately to the environment.
7. Distinguish a proposed production rollout from an executed operation.

Routine safe reads and local reproductions should proceed within existing authorization.
If evidence is unavailable, state the gap and the next discriminating check.

## Diagnose queries and indexes

- Compare estimated/actual rows, loops, filters, sorts, and buffers together.
- Distinguish slow execution from waiting for a connection or lock.
- Evaluate sequential scans as plan choices, not automatic defects.
- Investigate insufficient statistics when cardinality estimates are misleading.
- Consider correlated-column statistics when the workload supports that need.
- Design indexes around predicates, ordering, operators, distribution, and existing indexes.
- Include storage, write amplification, maintenance, and migration cost in the decision.
- Check version-specific planner behavior; avoid absolute rules about unused leading columns.
- Preserve semantics when changing joins, aggregation, pagination, casts, or NULL handling.
- Compare the same representative operation before and after a focused change.

Do not disable planner strategies globally to make one benchmark choose a preferred plan.
Do not add multiple speculative indexes without evidence of their purpose.

## Reason about transactions and locks

1. Identify the isolation level and business invariant being protected.
2. Model concurrent operations, repeated reads, writes, and retries.
3. Use constraints and suitable locking/isolation to enforce the required property.
4. Keep transactions scoped to work requiring their guarantees.
5. Examine implicit DDL locks, blockers, acquisition order, and transaction lifetime.
6. Retry the complete logical transaction when its guarantees require that.
7. Classify errors before retrying; preserve idempotency of external side effects.
8. Distinguish statement, lock-wait, transaction, and idle-in-transaction timeouts.

Choose timeout scope and values from requirements rather than universal defaults.
Do not assume a transaction prevents every concurrency anomaly.

## Plan compatible schema changes

- Inspect whether the migration runner automatically wraps commands in a transaction.
- Check locks, rewrite/backfill behavior, and coexistence with readers and writers.
- Stage changes when compatibility requires it and keep each step verifiable.
- Check CREATE INDEX CONCURRENTLY restrictions and transaction-block incompatibility.
- Account for additional work, waiting transactions, and invalid indexes after failure.
- Define observation, cleanup/retry, and recovery for the exact operation.
- Verify resulting schema and index validity before declaring a migration complete.
- Execute production changes only when included in the authorized task.

Do not describe concurrent index creation as impact-free.
Do not assume reverse migrations restore deleted data.
Avoid changing row-level authorization unless that requirement belongs to the task.

## Examine connection behavior

1. Inventory processes, workers, pool sizes, and other database consumers.
2. Separate client connections, server connections, queueing, and active statements.
3. Check how session, transaction, or statement pooling affects application assumptions.
4. Verify prepared-statement/session-feature support in the actual pooler configuration.
5. Investigate leaked transactions and long checkouts before increasing limits.
6. Validate under representative concurrency, not only a single isolated query.

## Output and completion

Return the mechanism or chosen design, the SQL/schema change when appropriate,
supporting evidence, validation performed, and material operational limits.
For migrations, include compatibility and recovery steps proportional to impact.
Finish when correctness is preserved, the requested objective has supporting evidence,
and unmeasured behavior or unexecuted operations are identified.

Read [worked examples](references/worked-examples.md) when choosing a concrete implementation or investigating the illustrated failure modes.
