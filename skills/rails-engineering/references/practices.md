# Rails practices and source map

> **Scope and safety:** Examples explain engineering decisions; they do not grant authority to execute them. Complete requested implementation and relevant verification within the user's current scope and actual permissions. Inspect effects before running commands, preserve existing work, and avoid deletion, data loss, secret exposure, or service disruption. Report observed results separately from checks that remain unexecuted.

Reviewed: 2026-11-30. This is an original synthesis. Resolve every API against the application's installed version; the links below are research entry points, not a request to upgrade.

## Query reasoning

Model the result before choosing eager loading. A join that filters children can change which parent records qualify or which children are loaded. A separate count query, a scoped association, and a preloaded collection have different semantics. Check row multiplicity, ordering, and pagination using representative records with zero, one, and several matching children.

Use SQL shape and representative measurements to choose an approach. For authorized implementation, collect missing evidence with controlled data after inspecting query and application effects; do not generate workload that risks service disruption. Explain why the chosen relation preserves the requested meaning. Avoid treating every extra query as worse than every join.

Source: [Active Record Query Interface](https://guides.rubyonrails.org/active_record_querying.html), especially eager loading, aggregates, batching, and strict loading.

## Constraints and transactions

A uniqueness validation can race with another connection. Design the corresponding database uniqueness rule using the same scope and intended comparison semantics. Treat an existing duplicate as a data condition to resolve before adding a constraint.

A transaction protects its connection, not all systems touched by the code. An external side effect remains external. Check whether an exception aborts the transaction and whether a nested block uses a savepoint before designing recovery.

Sources:

- [Active Record Validations](https://guides.rubyonrails.org/active_record_validations.html), uniqueness.
- [Active Record Transactions API](https://api.rubyonrails.org/classes/ActiveRecord/Transactions/ClassMethods.html), connection scope, errors, and nesting.

## Commit timing and jobs

Trace when a job can observe data. Check the configured backend and Rails version before relying on transactional enqueue behavior. An after-commit action solves visibility timing but leaves a separate delivery-failure problem when publishing to another system. Choose retry, deduplication, or an outbox only when the required delivery contract justifies it.

Keep callbacks whose responsibility belongs to record lifecycle. Review callbacks that launch remote business operations for hidden execution paths and retry semantics.

Sources:

- [Active Job Basics](https://guides.rubyonrails.org/active_job_basics.html), transactional integrity, retries, and missing records.
- [Active Record Callbacks](https://guides.rubyonrails.org/active_record_callbacks.html), transaction callbacks and lifecycle timing.

## Schema evolution

For a populated table, consider existing violations, the lock required by each operation, and the overlap between application versions. A staged migration may be appropriate; it is not an automatic requirement for every table. A rollback plan must address data and consumers, not just reversal of DDL syntax.

Source: [Active Record Migrations](https://guides.rubyonrails.org/active_record_migrations.html), transaction behavior, reversible operations, and schema management.

## Reloading and tests

A reloaded constant can name a different class object while an older object remains cached elsewhere. Investigate registries and boot-time references before patching the loader. For repeated setup, use an appropriate Rails hook and keep it idempotent.

Map verification to the application's test framework and layer: a database invariant needs database evidence, while request behavior needs a request-level or system-level observation. For authorized implementation, create controlled fixtures and run relevant checks after inspecting setup, callbacks, jobs and teardown effects. Respect actual permission limits and identify checks that remain blocked. Do not introduce a new framework just to follow a sample.

Sources:

- [Autoloading and Reloading Constants](https://guides.rubyonrails.org/autoloading_and_reloading_constants.html).
- [Testing Rails Applications](https://guides.rubyonrails.org/testing.html).

## Public skill inspiration

Reviewed [palkan/layered-rails-skills](https://github.com/palkan/layered-rails-skills), including its [core skill](https://github.com/palkan/layered-rails-skills/blob/master/layered-rails/skills/layered-rails/SKILL.md). The repository README declares MIT licensing.

The useful design idea is to inspect responsibility boundaries and use focused references. This skill does not copy upstream text, require its gem choices, impose its layer taxonomy, or adopt numerical extraction thresholds. Check the applicable license and preserve required notices if later importing upstream material rather than writing an original synthesis.
