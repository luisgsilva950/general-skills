# Starting Simple: Practices and Sources

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed: **2026-11-30**. This is an original synthesis of primary documentation and the user's explicit Rails preference. Match documentation to the selected or installed version before using commands or APIs. Versioned examples below are evidence snapshots, not automatic upgrade targets.

## Decision examples

- A small workflow application with relational records, uploads, and email is a reasonable Rails candidate. Start with the first workflow, adding Active Storage and Action Mailer when that workflow needs them. Queued delivery also requires an executing backend.
- A Python application whose central capability depends on a Python library can justify Django or FastAPI. Compare integrated web features with the actual API workload before assembling extra packages.
- A rich React application can share a repository/deployment with server capabilities. Verify host limits before assuming a route handler can run a long job or hold a websocket open.
- Count a web process, worker process, and database as operating responsibilities even when one host runs them. Count distinct database services separately from database files or logical databases.
- A cache needs a correctness model, invalidation, and capacity planning. A realtime transport needs delivery/reconnection behavior and lifecycle management. Neither is a default product requirement.
- Keep a simple feature synchronous when latency and reliability allow it. When background execution is necessary, choose durability/retry semantics deliberately and verify actual worker consumption with controlled effects in the authorized environment. Report any worker behavior that remains unverified.

## Primary source groups

### 1. Rails application path

[Rails Getting Started](https://guides.rubyonrails.org/getting_started.html) covers the integrated path through models, views, authentication, attachments, mail, jobs, caching, and deployment. Use only the capabilities the slice needs. Generated defaults and setup commands vary by release.

### 2. Solid Queue

[Official Solid Queue README](https://github.com/rails/solid_queue/blob/main/README.md) documents its Active Job role, database configuration, worker/dispatcher processes, concurrency, and execution through `bin/jobs` or configured process integration. Avoid calling a database-backed queue infrastructure-free.

### 3. Solid Cache

[Official Solid Cache repository](https://github.com/rails/solid_cache) documents the Active Support cache store, database configuration, capacity/age controls, and expiry through a thread or configured job. A cache is not the application's authoritative record store.

### 4. Solid Cable

[Official Solid Cable repository](https://github.com/rails/solid_cable) documents the Action Cable adapter, database polling, connection configuration, and retention/trimming. Database-backed subscriptions still have operational costs; do not infer durable business-event delivery from a websocket adapter.

### 5. Django tasks

[Django 6.0 Tasks](https://docs.djangoproject.com/en/6.0/topics/tasks/) explicitly distinguishes task definition/queuing from worker execution. Built-in backends are for development/testing; ImmediateBackend executes inline and DummyBackend does not execute work. Production execution needs an appropriate backend and worker/service.

### 6. FastAPI and Python persistence

[FastAPI SQL tutorial](https://fastapi.tiangolo.com/tutorial/sql-databases/) demonstrates SQLModel, which builds on SQLAlchemy; this is a tutorial choice rather than a requirement that every API needs a database. [SQLAlchemy Session Basics](https://docs.sqlalchemy.org/en/20/orm/session_basics.html) and the [Alembic tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html) establish a separate, coherent ORM/migration option. Verify session ownership and migration setup when using it.

[FastAPI Background Tasks](https://fastapi.tiangolo.com/tutorial/background-tasks/) covers after-response work in the application process and distinguishes it from heavier multi-process/server job infrastructure. It does not establish restart-safe durable queue semantics for the in-process facility.

### 7. React with server capabilities

[Next.js backend-for-frontend guide](https://nextjs.org/docs/app/guides/backend-for-frontend) covers public HTTP endpoints, server-side access checks, and deployment limitations. Some hosts execute handlers as functions with timeouts and no shared request state; the guide specifically discusses websocket limitations on those hosts. Do not treat this as a claim about every deployment.

### 8. TypeScript data access

[Prisma overview, versioned v6 page](https://www.prisma.io/docs/orm/v6/overview/introduction/what-is-prisma) describes its generated client and migration system. [Drizzle overview](https://orm.drizzle.team/docs/overview) describes its SQL-like/relational APIs and opt-in schema tooling. Select one based on the actual database/runtime and team requirements; inspect the chosen version's configuration instead of copying another major version's setup.

## Attribution and reuse

No upstream skill text or code was copied. The stack-selection workflow and conditional rules are original. Sources above document technical capabilities; they do not authorize running installers, changing application architecture, or deploying. The personal preference for Rails with Active*/Solid* was explicitly provided by the user on 2026-11-30.
