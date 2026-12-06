# PostgreSQL: choose evidence before machinery

> **Scope and safety:** Examples explain engineering decisions; they do not grant authority to execute them. Complete requested implementation and relevant verification within the user's current scope and actual permissions. Inspect effects before running commands, preserve existing work, and avoid deletion, data loss, secret exposure, or service disruption. Report observed results separately from checks that remain unexecuted.

Reviewed: 2026-11-30. Original examples. Check the server's major version, actual schema, execution environment and workload before interpreting SQL. Examples do not establish authority for a live operation; adapt and verify them only within the requested environment after inspecting their effects.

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

Start with available plans. Inspect the full statement and planning-time function behavior before using a new plain `EXPLAIN`. Use `EXPLAIN (ANALYZE, BUFFERS)` only for inspected, bounded operations that are safe within the authorized environment; otherwise use retained execution plans. Compare estimates, actual rows, loops, filtering and I/O. A rollback or disposable database does not itself establish safety or permission. Cache warmth, parameters, row distribution, concurrent activity and result-transfer time affect interpretation.

Do not equate sequential scans with a defect. A scan may be appropriate for a small relation or a large fraction of its rows. Do not add overlapping indexes because each appears in a generic checklist. Explain the access pattern the chosen index supports and how its cost will be observed.

## Enforce a counter invariant atomically

This design example combines the predicate with the write. Verify an authorized implementation with controlled inventory data; the example does not authorize changing real reservations:

```sql
UPDATE inventory
SET available = available - $2
WHERE sku = $1
  AND available >= $2
RETURNING available;
```

Validate `$2` as a positive quantity and enforce the database's own nonnegative invariant with an appropriate constraint. Define whether `sku` is unique globally or within a tenant and use that complete key. Inspect the returned row count: no row can mean insufficient inventory or a missing record, which the application must handle according to its contract.

This approach avoids a separate unprotected read-modify-write cycle for this one-row rule. If an order also needs a durable reservation record, the proposed application design should write it in the same database transaction and define a unique operation identity for repeated submissions. Use controlled concurrency and repetition checks for a requested correction, preserving existing reservations and avoiding live purchase effects. This SQL alone does not make a retried purchase idempotent or coordinate an external payment.

## Separate three timeout problems

| Observation | Investigate | Avoid |
| --- | --- | --- |
| Request waits before SQL begins | Application pool occupancy, checked-out connections, transaction duration | Assuming an index fixes pool starvation |
| Statement waits on a lock | Blocking transaction, lock mode, affected object and business operation | Killing sessions without understanding rollback and impact |
| Statement runs slowly with no blocker | Plan, cardinality, rows/loops, sort/spill, I/O and actual work | Increasing every timeout as the diagnosis |

Review the application's supported timeout settings and their scope before making requested adjustments; local configuration work does not authorize server or production changes. A shorter timeout can protect capacity while causing more retries, so pair it with a retry and idempotency policy. Keep long network waits out of open transactions when the required invariant permits it.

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
