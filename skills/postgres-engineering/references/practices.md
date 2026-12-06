# PostgreSQL practices and sources

> **Scope and safety:** Examples explain engineering decisions; they do not grant authority to execute them. Complete requested implementation and relevant verification within the user's current scope and actual permissions. Inspect effects before running commands, preserve existing work, and avoid deletion, data loss, secret exposure, or service disruption. Report observed results separately from checks that remain unexecuted.

Reviewed: 2026-11-30. Select documentation for the installed server major version.
These are original notes; verify syntax and restrictions in the linked sources.

## Decisions and examples

| Situation | Useful decision | Pitfall |
| --- | --- | --- |
| Fast alone, timeout under load | Separate execution from connection/lock waits | Adding an index before finding the wait |
| Actual and estimated rows diverge | Examine distribution and statistics | Inferring a plan from query text alone |
| Compound index proposed | Match operators, predicates, order, workload | Rigid folklore without a plan/version |
| Transaction-wrapped migration | Check DDL transaction restrictions | Concurrent index build inside a transaction |
| Concurrent index build fails | Inspect validity and cleanup/retry path | Assuming failure leaves no overhead |
| Serialization failure | Revisit the complete transaction | Retry one statement using stale assumptions |

EXPLAIN ANALYZE executes the statement; use it only for inspected, bounded operations
that are safe within the authorized environment. Distinguish estimates from measurements.
A new plain EXPLAIN also requires inspecting the statement and planning-time function
behavior before treating it as observational. Rollback does not authorize writes and
does not guarantee reversal of sequence advancement, external effects, or operational load.
For database-enforced row authorization, inspect actual roles/policies before changes.

## Primary references

1. [PostgreSQL: Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
   — Plans, estimates versus execution, buffers, and ANALYZE effects.
2. [PostgreSQL: Statistics Used by the Planner](https://www.postgresql.org/docs/current/planner-stats.html)
   — Distribution, cardinality, and correlated-column statistics.
3. [PostgreSQL: Multicolumn Indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html)
   — Index-specific column behavior and version-dependent planner strategies.
4. [PostgreSQL: CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html)
   — Concurrent builds, transaction restrictions, and invalid-index recovery.
5. [PostgreSQL: Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html)
   — Conflicts, implicit acquisition, and lock lifetime.
6. [PostgreSQL: Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
   — Visibility, concurrency, and sequence behavior outside rollback guarantees.
7. [PostgreSQL: Client Connection Defaults](https://www.postgresql.org/docs/current/runtime-config-client.html)
   — Distinct timeout semantics and configuration scope.
8. [PgBouncer: Configuration](https://www.pgbouncer.org/config.html)
   — Pooling modes, client/server limits, and configuration-specific capabilities.
9. [PostgreSQL: Function Volatility Categories](https://www.postgresql.org/docs/current/xfunc-volatility.html)
   — Function effects, planner evaluation, and why a volatility label or SELECT syntax alone does not establish a no-effect operation. Inspect function definitions and existing plans when behavior is uncertain.

## Public skill reviewed

[Supabase Postgres Best Practices](https://github.com/supabase/agent-skills/blob/main/skills/supabase-postgres-best-practices/SKILL.md)
offers an inventory of query, connection, schema, security, and concurrency concerns.
Its [MIT license](https://github.com/supabase/agent-skills/blob/main/LICENSE) identifies Supabase,
copyright 2026. This skill uses original text and does not copy its rules, SQL, or fixed performance claims.
Preserve upstream notices if substantial licensed material is imported later.
