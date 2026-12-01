# Contract practices

Read-only reference: the designs, code snippets, configuration changes and verification procedures below are explanatory material or unexecuted operator-run plans. Inspect existing evidence only. Do not apply, save or execute changes, run tests, or delete anything. Keep any proposed revision in the response.

Reviewed 2026-11-30. Original engineering guidance.

For external effects, distinguish rejected, completed and unknown outcomes. Deduplicate or reconcile at the effect boundary. A reused logical key with different intent needs explicit conflict behavior.

For datasets, specify scope, filters, period, coverage, pagination and provenance when consumers require them. Define granularity, key uniqueness and units before joining results. Shape validation does not prove completeness.

For UI persistence, distinguish transient stream events from authoritative state. Define stable component/action identity and how outcomes, errors and pending work are reconstructed without replaying commands.

For migrations, specify the coexistence window and persisted data compatibility. If a transformation is irreversible, explain the restore or forward-repair boundary rather than promising arbitrary rollback.

## Sources

- [AWS: Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/): identity, intent and late arrivals.
- [AWS: Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/): ambiguous side effects and retry amplification.
- [PostgreSQL: Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html): use the server-version equivalent.
- [Michael Nygard: Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions): context, status and consequences.
