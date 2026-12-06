# Transaction mechanisms by stack

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed 2026-11-30. Original synthesis. Match APIs and defaults to installed versions.

| Stack | Mechanisms to inspect | Important boundary |
| --- | --- | --- |
| Rails / Ruby | Active Record transaction blocks, constraints, locking, after_commit; Active Job and Solid Queue when needed | Transactions are connection-scoped. Verify database/adapter configuration before claiming atomic enqueue. |
| Python / Django | transaction.atomic, savepoints, on_commit, constraints, select_for_update where supported | on_commit defers work; it does not make an external broker part of the database commit. |
| Python / SQLAlchemy | Session.begin / AsyncSession.begin, constraints, conditional statements and locks | Keep session ownership per concurrent unit; do not share one mutable AsyncSession among concurrent tasks. |
| Node / TypeScript | node-postgres checked-out client and BEGIN/COMMIT/ROLLBACK; use existing ORM transaction API when present | The application design must use the same client for every statement and release it after completion. Inspect this statically; independent pool.query calls are not one transaction. |
| PostgreSQL | Isolation, constraints, row locks, savepoints and bounded transaction retries | Choose the mechanism for the actual invariant. External effects remain outside a local database transaction. |

## Commit and publish example

Creating a record and sending a notification are two effects. An after-commit callback avoids sending based on rolled-back data, but publication can fail after commit. If guaranteed eventual dispatch is required, persist dispatch intent with the business change and make the later dispatcher recoverable and duplicate-tolerant. If best-effort delivery is acceptable, say so instead of adding unnecessary machinery.

## Primary sources

- [Active Record transactions](https://api.rubyonrails.org/classes/ActiveRecord/Transactions/ClassMethods.html): connection scope, rollback, nesting and callbacks.
- [Rails Active Job](https://guides.rubyonrails.org/active_job_basics.html): adapter and enqueue-after-commit behavior. Versioned guides differ; inspect the actual version.
- [Django transactions](https://docs.djangoproject.com/en/6.0/topics/db/transactions/): atomic blocks, callbacks and test boundaries.
- [SQLAlchemy transaction management](https://docs.sqlalchemy.org/en/20/orm/session_transaction.html) and [session ownership](https://docs.sqlalchemy.org/en/21/orm/session_basics.html): use the project's version.
- [node-postgres transactions](https://node-postgres.com/features/transactions): same-client requirement.
- [PostgreSQL isolation](https://www.postgresql.org/docs/current/transaction-iso.html): concurrency semantics and retries.
- [AWS idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/): logical request identity and ambiguous external outcomes.
