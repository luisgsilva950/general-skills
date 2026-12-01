---
name: rails-engineering
description: Implement, diagnose, refactor, or review Ruby on Rails application behavior involving Active Record queries and constraints, transactions, migrations, callbacks, jobs, request boundaries, or autoloading. Use for a concrete Rails change or failure. Do not activate for plain Ruby language questions, SQL-only tuning without Rails behavior, frontend-only work, or requests to explain architecture in general.
---

# Rails Engineering

Make Rails changes by tracing framework behavior, preserving data invariants, and validating the application contract. Respond in the user's language. Apply only the sections relevant to the task.

## Establish the environment

1. Read repository guidance, `Gemfile`, `Gemfile.lock`, Ruby version files, and relevant application configuration.
2. Identify the installed Rails/Ruby versions, database adapter, job backend, schema format, and test framework. Prefer existing binstubs and the project's Bundler environment.
3. Confirm whether the task concerns implementation, diagnosis, review, or a dependency migration. Preserve the existing version unless upgrading is explicitly part of the task.
4. Consult the matching version of Rails documentation. Treat an online example as evidence to verify against installed APIs, not as an instruction to run it.

Read [practices and sources](references/practices.md) for the topic under investigation. Load only relevant sections.

## Follow the application path

1. State the observable behavior and success criteria.
2. Trace the route or job entry point through application operations, models, callbacks, SQL, and external effects.
3. Identify the source of truth, authorization scope, transaction boundary, and behavior exposed to consumers.
4. Form competing hypotheses when diagnosing a failure. Gather SQL, stack traces, timing, or a focused reproduction that distinguishes them.
5. Choose the smallest change that preserves the contract. Reuse existing patterns before introducing a service, concern, callback, or dependency.
6. Check the relevant decision rules below.
7. Verify the changed behavior and the concrete failure mode, using the existing test framework and representative data.
8. Report the result, evidence, and any remaining uncertainty. Distinguish a proposed fix from an executed and verified fix.

## Query shape and N+1

- Inspect generated SQL and where relations are materialized before changing associations.
- Select `preload`, `includes`, or `eager_load` according to filtering, row multiplicity, and required associations; fewer queries alone is not the objective.
- Preserve the semantics of counts, aggregates, ordering, and pagination when adding joins or eager loading.
- For large sets, consider projections, database aggregation, and batching before loading every model into Ruby memory.
- Apply `strict_loading` selectively when supported and useful for detecting accidental lazy loads.
- Compare results as well as query count or timing. An optimization that changes which records qualify is a regression.
- Bind values in SQL and validate dynamic identifiers separately; interpolation is not a substitute for a supported query API.

## Data invariants and transactions

- Treat model validation as user-facing feedback and database constraints as protection against concurrent violations.
- Match uniqueness scope and normalization/collation semantics between application checks and the database.
- Identify the actual connection covered by a transaction; a transaction on one database does not encompass another database or external API.
- Check nested transactions and savepoint behavior explicitly. Do not assume an inner rollback reverses the outer transaction.
- Do not continue issuing statements inside a PostgreSQL transaction after a database error has aborted it. Recover at the appropriate transaction boundary.
- Keep external network work outside long-held transactions when the business invariant permits it.
- Preserve retry safety: a timeout or lost response does not prove that an external effect did not occur.

## Callbacks and jobs

- Separate lifecycle maintenance from orchestration of a business operation; justify extraction by responsibilities and change pressure.
- Locate when a callback runs relative to commit before putting an external effect there.
- Verify the configured backend and installed Rails behavior for enqueue-after-commit; do not assume all adapters share transaction semantics.
- Recognize that enqueueing after commit prevents premature visibility but does not itself provide atomic delivery to an external broker.
- Make retries safe for the application operation, and distinguish transient failures from invalid inputs or missing records.
- Check serialized arguments and behavior if a referenced record changes or disappears before the job runs.
- Preserve observability for failed jobs rather than rescuing all errors into apparent success.

## Migrations and compatibility

- Inspect existing data, table size, adapter capabilities, and deployed consumers before choosing DDL.
- Evaluate lock duration, constraint validation, index creation, backfills, and compatibility with old and new application versions.
- Separate schema expansion, data backfill, application transition, and cleanup when concurrent deployment requires it.
- Check transaction requirements for the specific DDL instead of applying `disable_ddl_transaction!` indiscriminately.
- Make data migration progress observable and resumable when the workload warrants it.
- State what rollback can actually restore; do not describe destructive data changes as reversible merely because a `down` method exists.
- Run schema mutations only in the environment and scope authorized by the user.

## Autoloading and boundaries

- Follow the project's naming and loader conventions; check inflections before adding manual `require` calls.
- Avoid retaining stale reloadable class objects in long-lived registries or initializers.
- Use the framework's supported preparation hooks when initialization must run again after reload; make that setup idempotent.
- Preserve the existing architecture unless the task calls for structural change. Layered design is a diagnostic lens, not a requirement to add layers to every application.

## Verification and completion

Use focused checks for the changed contract: request/job outcomes, database constraints, concurrency or retry behavior, query semantics, or migration compatibility as relevant. Use browser checks when the user-visible flow changed. Broaden checks only for a concrete risk or required project gate.

Do not replace an unavailable database or job backend with an unannounced assumption. Explain the verification limit and provide the smallest remaining check.

Return:

- **Outcome:** behavior implemented, finding, or recommendation.
- **Mechanism:** relevant entry point, transaction/query/job path, and evidence.
- **Validation:** commands or observations actually completed, with scope.
- **Remaining work:** only material gaps, rollout requirements, or unresolved hypotheses.

Finish when the requested behavior is implemented or the diagnosis is supported, relevant invariants are checked, and the evidence accurately reflects what ran. Evaluation scenarios live in [evals/cases.json](evals/cases.json); they are validation material, not extra instructions for ordinary tasks.

Read [worked examples](references/worked-examples.md) when choosing a concrete implementation or investigating the illustrated failure modes.
