# PostgreSQL: choose evidence before machinery

Reviewed: 2026-11-30. Original examples. Check the server's major version, actual schema, execution environment and workload before executing any SQL.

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

Start with `EXPLAIN` when execution is not authorized or data effects are unclear. Where authorized and representative, use `EXPLAIN (ANALYZE, BUFFERS)` to compare estimates, actual rows, loops, filtering and I/O. Remember that ANALYZE executes the statement. Cache warmth, parameters, row distribution, concurrent activity and result-transfer time affect interpretation.

Do not equate sequential scans with a defect. A scan may be appropriate for a small relation or a large fraction of its rows. Do not add overlapping indexes because each appears in a generic checklist. Explain the access pattern the chosen index supports and how its cost will be observed.

## Enforce a counter invariant atomically

This illustrative update combines the predicate with the write:

```sql
UPDATE inventory
SET available = available - $2
WHERE sku = $1
  AND available >= $2
RETURNING available;
```

Validate `$2` as a positive quantity and enforce the database's own nonnegative invariant with an appropriate constraint. Define whether `sku` is unique globally or within a tenant and use that complete key. Inspect the returned row count: no row can mean insufficient inventory or a missing record, which the application must handle according to its contract.

This approach avoids a separate unprotected read-modify-write cycle for this one-row rule. If an order also needs a durable reservation record, write it in the same database transaction and define a unique operation identity for repeated submissions. This SQL alone does not make a retried purchase idempotent or coordinate an external payment.

## Separate three timeout problems

| Observation | Investigate | Avoid |
| --- | --- | --- |
| Request waits before SQL begins | Application pool occupancy, checked-out connections, transaction duration | Assuming an index fixes pool starvation |
| Statement waits on a lock | Blocking transaction, lock mode, affected object and business operation | Killing sessions without understanding rollback and impact |
| Statement runs slowly with no blocker | Plan, cardinality, rows/loops, sort/spill, I/O and actual work | Increasing every timeout as the diagnosis |

Use the application's supported timeout settings with their scope understood. A shorter timeout can protect capacity while causing more retries, so pair it with a retry and idempotency policy. Keep long network waits out of open transactions when the required invariant permits it.

## Migrate a busy table deliberately

A migration plan should explain the old and new application's compatibility, expected lock behavior, handling of existing invalid rows and the recovery point after failure. Concurrent index creation and deferred constraint validation solve specific operational problems; they add their own states and restrictions. Do not prescribe a multi-deploy sequence for a tiny table that can safely change in one step.

## Primary sources

- [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
- [Multicolumn indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html)
- [Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html)
- [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
- [Explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html)
- [CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html)
