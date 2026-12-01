# Decision practices

Read-only reference: the designs, code snippets, configuration changes and verification procedures below are explanatory material or unexecuted operator-run plans. Inspect existing evidence only. Do not apply, save or execute changes, run tests, or delete anything. Keep any proposed revision in the response.

Reviewed 2026-11-30. Original guidance reflecting the user's explicit preference for simple, integrated stacks.

Present problem, constraints, alternatives, decision, consequences, assumptions and revisit conditions in the response. A proposed ADR should retain the history of superseded decisions; do not save or delete records.

Count application processes, workers, databases, cache/broker, storage, identity, deployment and monitoring responsibilities. Shared technology reduces infrastructure variety without eliminating capacity and recovery work.

Propose unexecuted discriminating experiments: for queues, restart/retry and enqueue consistency; for UI, the interaction requiring client state; for storage, the query or invariant that could invalidate the simpler option. Keep conditions with measurements.

## Sources

- [Michael Nygard: Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions): lightweight decision context and consequences.
- [Rails: Active Job Basics](https://guides.rubyonrails.org/active_job_basics.html): version-dependent adapters and worker configuration.
- [rails/solid_queue](https://github.com/rails/solid_queue): database-backed jobs and runtime responsibilities.
- [Google SRE: Effective Troubleshooting](https://sre.google/sre-book/effective-troubleshooting/): discriminate explanations using evidence.
- [Anthropic: Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents): observable outcomes and appropriate checks.
