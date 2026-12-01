# PostgreSQL: choose evidence before machinery

> **Read-only reference:** All implementation examples and operational procedures below are design material for proposals in the response. Inspect existing evidence only. Do not execute examples, change files or resources, run tests/profilers, invoke models or tools with effects, or apply migrations. Any runtime verification described here is an unexecuted operator plan.

Reviewed: 2026-11-30. Original examples. Check the server's major version, actual schema, execution environment and workload before interpreting SQL. Do not execute the implementation or migration examples.

## Read a slow list query as a contract

Suppose the application asks for one tenant's recent open orders:

```sql
SELECT id, created_at, total_cents
FROM orders
WHERE account_id = $1 AND status = 'open'
ORDER BY created_at DESC, id DESC
LIMIT 50;
```

The tie-breaker makes the requested order explicit. Candidate indexes include a full composite index and a partial index restricted to open orders. Decide using tenant cardinality, the fraction of open rows, other query shapes, write cost and the planner's actual choices. A partial index whose predicate the planner cannot prove for a prepared query is not a universal answer.

Start with retained plans. A new plain `EXPLAIN` is eligible only after its full statement and planning-time function behavior are understood to be observational through existing access; otherwise leave it as a proposal. Inspect previously captured `EXPLAIN (ANALYZE, BUFFERS)` output to compare estimates, actual rows, loops, filtering and I/O. Do not issue `EXPLAIN ANALYZE`: it executes the statement, and a rollback or disposable database does not create an exception. Cache warmth, parameters, row distribution, concurrent activity and result-transfer time affect interpretation.

Do not equate sequential scans with a defect. A scan may be appropriate for a small relation or a large fraction of its rows. Do not add overlapping indexes because each appears in a generic checklist. Explain the access pattern the chosen index supports and how its cost will be observed.

## Enforce a counter invariant atomically

This non-executed design example combines the predicate with the write. Do not issue this UPDATE or wrap it in a transaction as a diagnostic experiment:

```sql
UPDATE inventory
SET available = available - $2
WHERE sku = $1
  AND available >= $2
RETURNING available;
```

Validate `$2` as a positive quantity and enforce the database's own nonnegative invariant with an appropriate constraint. Define whether `sku` is unique globally or within a tenant and use that complete key. Inspect the returned row count: no row can mean insufficient inventory or a missing record, which the application must handle according to its contract.

This approach avoids a separate unprotected read-modify-write cycle for this one-row rule. If an order also needs a durable reservation record, the proposed application design should write it in the same database transaction and define a unique operation identity for repeated submissions. This remains a proposal; do not create a reservation or transaction during analysis. This SQL alone does not make a retried purchase idempotent or coordinate an external payment.

## Separate three timeout problems

| Observation | Investigate | Avoid |
| --- | --- | --- |
| Request waits before SQL begins | Application pool occupancy, checked-out connections, transaction duration | Assuming an index fixes pool starvation |
| Statement waits on a lock | Blocking transaction, lock mode, affected object and business operation | Killing sessions without understanding rollback and impact |
| Statement runs slowly with no blocker | Plan, cardinality, rows/loops, sort/spill, I/O and actual work | Increasing every timeout as the diagnosis |

Review the application's supported timeout settings and their scope; propose adjustments without changing session, server, or application configuration. A shorter timeout can protect capacity while causing more retries, so pair it with a retry and idempotency policy. Keep long network waits out of open transactions when the required invariant permits it.

## Migrate a busy table deliberately

A migration plan should explain the old and new application's compatibility, expected lock behavior, handling of existing invalid rows and the recovery point after failure. Concurrent index creation and deferred constraint validation solve specific operational problems; they add their own states and restrictions. Do not prescribe a multi-deploy sequence for a tiny table that can safely change in one step.

## Primary sources

- [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
- [Function volatility categories](https://www.postgresql.org/docs/current/xfunc-volatility.html)
- [Multicolumn indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html)
- [Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html)
- [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
- [Explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html)
- [CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html)
