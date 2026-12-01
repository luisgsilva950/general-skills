---
name: start-simple-project
description: Choose a minimal technical stack and implement a working first feature when starting a new application, prototype, or MVP. Use for starting from zero, reducing initial infrastructure, or comparing stack choices against concrete requirements. Do not activate for an isolated bug in an established application, force a stack migration, or override an explicitly chosen language or framework.
---

# Start Simple Project

Choose the smallest system that delivers the required behavior, then make one useful path work end to end. Respond in the user's language. Simplicity means fewer independently operated components and fewer concepts needed to change the product.

## Preference and boundaries

The user explicitly prefers Rails and its integrated Active* and Solid* components for suitable new projects. Treat this as the starting preference, not an unconditional framework requirement. An explicit stack choice, deployment constraint, required ecosystem, or existing team capability can justify another choice.

Prefer a modular monolith with clear responsibilities and one application deployment. Keep ordinary module boundaries in the same process until an actual ownership, scaling, isolation, or deployment requirement justifies separation.

Use [practices and sources](references/practices.md) for version-sensitive capabilities and stack examples. These examples are decision aids, not mandatory shopping lists.

## Establish the smallest useful scope

1. Extract the primary user, their first useful action, required data, and observable success condition.
2. Identify hard constraints: existing code, language, hosting, authentication, sensitive data, integrations, offline use, and delivery deadline.
3. State assumptions where information is missing. Ask only when an unresolved choice prevents useful implementation or could materially change the result.
4. Select one vertical slice: an actual interface or endpoint, application behavior, persistence when needed, and a visible result.
5. Identify the failure cases that matter for this slice: invalid input, unauthorized access, external failure, or interrupted work.
6. Separate requirements of the slice from speculative future capabilities. A prototype does not need an infrastructure roadmap implemented in advance.

## Select the stack

1. Inspect the repository and available runtime before scaffolding. Do not overwrite an existing application or regenerate its dependency setup.
2. For a fresh project, verify supported runtime/framework versions and the target host. For an existing project, use its manifests and lockfiles as the version basis.
3. Start with the user's Rails preference when the project is an ordinary web application with relational data and interactive workflows.
4. Compare alternatives only when a real requirement changes the choice. Explain one or two consequential tradeoffs instead of creating an exhaustive ranking.
5. Count operational components: application deployment, database services, worker processes, brokers, object storage, and external services. A dependency count is a different measure.
6. Choose a database based on concurrency, data, hosting, operations, and team needs; do not assume every project needs PostgreSQL or that SQLite fits every deployment.
7. Lock the chosen dependencies using the ecosystem's normal tooling. Do not upgrade unrelated dependencies or substitute versions silently.
8. Record the chosen stack, its necessary capabilities, and the condition that would justify each deferred component.

## Rails default: add capabilities when needed

| Need | Starting choice | Check before adding complexity |
| --- | --- | --- |
| Relational records and constraints | Active Record with one suitable database | Data invariants, migrations, deployment storage, and actual concurrency |
| HTML application and interaction | Rails views, then Hotwire where it helps | Whether the interaction needs additional browser state or an independent frontend |
| Durable asynchronous work | Active Job with a suitable backend; prefer Solid Queue when it fits | Retry behavior, idempotence, worker execution, database capacity, and connection configuration |
| Uploads | Active Storage | Actual file requirement, access control, persistent storage, and lifecycle |
| Email | Action Mailer | Provider/configuration, delivery expectations, and synchronous versus queued work |
| Shared cache | Rails cache API; consider Solid Cache | A measured or concrete need, invalidation, capacity, expiry, and correctness without cached data |
| Live subscriptions | Action Cable; consider Solid Cable | Whether ordinary requests, polling, or server events meet the need; hosting and retention |

Do not activate queues, caching, websockets, uploads, or mail merely because the generated application supports them. A generator may include their configuration without the feature needing to use them.

Database-backed Solid components can avoid an additional broker/cache service, but they still consume database capacity and may require workers or other running processes. Inspect generated configuration: separate logical databases, connections, or files are not necessarily separate database services.

Prefer plain requests and server rendering for the first slice when sufficient. Introduce a React frontend when its interaction model or an explicit requirement warrants the additional boundary.

## Alternatives driven by requirements

- **Django:** consider it for a Python application needing an integrated ORM, migrations, administration, authentication, and conventional web workflows. Verify installed-version support before using newer facilities.
- **Django Tasks:** the Django 6.0 framework defines/enqueues tasks but does not supply a production worker. Its built-in development/test backends do not establish durable background execution. Select and operate the needed backend/worker explicitly.
- **FastAPI:** consider it for an API-focused Python application or a Python-heavy integration. Add a persistence layer only if needed; SQLAlchemy with Alembic is one coherent relational choice. Do not assemble a separate service for each library.
- **FastAPI background work:** in-process BackgroundTasks is distinct from a durable job system. Add a worker/backend when work must survive restarts, run independently, or satisfy retry/scheduling requirements.
- **React/TypeScript:** when full-stack JavaScript is required, consider one application framework with server capabilities, such as Next.js. For a client-only application, use the existing or appropriate frontend setup without inventing a backend.
- **TypeScript persistence:** choose one suitable data-access and migration approach, such as Prisma or Drizzle, after checking database/runtime support. Do not add both without a concrete integration requirement.
- **Hosting matters:** verify server execution, request timeouts, writable storage, database connections, background work, and websocket support. A framework's API surface does not guarantee its host can run every workload.

## Build one real slice

1. Scaffold only the selected application and required components, using commands verified for the chosen versions.
2. Implement the actual user path through interface, validation, application rules, and persistence; avoid a demo that works only with hard-coded success data.
3. Keep authorization at the server boundary and scope records to the authenticated actor when the product needs access control. Reuse supported authentication facilities instead of inventing cryptography.
4. Put secrets in the environment or established secret store, document required configuration, and keep credentials out of fixtures and source files.
5. Implement relevant empty, loading, invalid, and failed states. Persisted data must survive the application's intended restart/deployment cycle.
6. Keep business boundaries readable with ordinary modules/classes/functions. Extract abstractions when concrete variation or repetition makes them useful.
7. Provide reproducible local setup, run, migration, and verification commands appropriate to this project.
8. Prepare the simplest suitable deployment shape. Identify required processes, persistent data, basic health/logging, and a backup/restore approach when real durable data is in scope.

## Verify and finish

Run the application or its relevant interface and exercise the selected path. Use focused tests for meaningful rules and risks, including server-side access checks when applicable. Verify persistence and any actually required background execution; an enqueued task alone does not prove it ran.

Check the real deployment environment when deployment is part of the task. Otherwise describe the prepared configuration and remaining concrete dependency without claiming a successful deployment.

Return:

- **Working result:** what the first user can now accomplish, with observed evidence.
- **Stack and reason:** the chosen technologies and the requirement each serves.
- **Operational inventory:** what must run or be managed, including required workers.
- **Verification:** actual commands/checks and material gaps.
- **Next threshold:** the next product requirement or measured constraint that would justify more complexity.

Finish when the authorized first slice works and the setup is reproducible, or when a specific external dependency blocks further progress. Do not stop at a stack recommendation when the user asked to build. Evaluation cases are in [evals/cases.json](evals/cases.json).
