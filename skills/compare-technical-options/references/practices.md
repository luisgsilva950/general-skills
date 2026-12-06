# Decision practices

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed 2026-11-30. Original guidance reflecting the user's explicit preference for simple, integrated stacks.

Record problem, constraints, alternatives, decision, consequences, assumptions and revisit conditions. Save an ADR when requested or appropriate to the authorized work, retaining the history of superseded decisions without deleting records.

Count application processes, workers, databases, cache/broker, storage, identity, deployment and monitoring responsibilities. Shared technology reduces infrastructure variety without eliminating capacity and recovery work.

Use discriminating experiments within the requested safe scope: for queues, restart/retry and enqueue consistency; for UI, the interaction requiring client state; for storage, the query or invariant that could invalidate the simpler option. Keep conditions with measurements and distinguish planned checks from executed ones.

## Sources

- [Michael Nygard: Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions): lightweight decision context and consequences.
- [Rails: Active Job Basics](https://guides.rubyonrails.org/active_job_basics.html): version-dependent adapters and worker configuration.
- [rails/solid_queue](https://github.com/rails/solid_queue): database-backed jobs and runtime responsibilities.
- [Google SRE: Effective Troubleshooting](https://sre.google/sre-book/effective-troubleshooting/): discriminate explanations using evidence.
- [Anthropic: Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents): observable outcomes and appropriate checks.
