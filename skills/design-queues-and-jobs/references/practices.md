# Queue options by stack

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed 2026-11-30. These are candidates with applicability conditions, not a requirement to install every technology.

| Stack | Candidate | Fit and cost |
| --- | --- | --- |
| Rails | Active Job + Solid Queue | Integrated database-backed jobs. Needs worker execution and supported database capacity; inspect queue database and transaction configuration. |
| Ruby / Rails | Sidekiq | Useful where its capabilities or existing operations justify Redis. Inspect serialization, retries, concurrency and delivery behavior. |
| Python / Django | Django Tasks on supported versions plus a production backend, or existing Celery | Django Tasks API does not itself supply production workers. Select a durable backend explicitly. |
| Python services | Celery with supported RabbitMQ/Redis broker | Adds worker and broker responsibilities; suitable when required job controls justify them. |
| FastAPI | BackgroundTasks for compatible in-process best-effort work; durable worker system for restart-resistant work | A post-response callback is not itself a durable queue. |
| Node / TypeScript | BullMQ | Redis-backed jobs; justify Redis and inspect retry/worker configuration. |
| Managed, stack-independent | SQS with a consumer/worker | Standard delivery may repeat messages. Managed infrastructure does not implement application idempotency. |

For an event-stream requirement, evaluate technology such as Kafka separately using current primary documentation. Do not choose a retained event log merely to send a periodic email.

## Practical distinctions

Backend deduplication is not necessarily permanent business deduplication. Define key scope, expiry and differing-payload behavior. Completion of a job function does not prove a downstream service's effect unless the contract establishes it.

on_commit or after_commit prevents enqueue-before-commit races but leaves a commit-to-publish failure window when publishing is a separate operation. Match the mechanism to the actual loss tolerance.

## Primary sources

- [Rails Active Job](https://guides.rubyonrails.org/active_job_basics.html): Solid Queue integration and transaction behavior.
- [Sidekiq best practices](https://github.com/sidekiq/sidekiq/wiki/Best-Practices): payloads, concurrency and idempotency.
- [Django Tasks](https://docs.djangoproject.com/en/6.0/topics/tasks/): production backend requirements.
- [Celery tasks](https://docs.celeryq.dev/en/stable/userguide/tasks.html): acknowledgments, retries and worker-loss nuances.
- [FastAPI BackgroundTasks](https://fastapi.tiangolo.com/tutorial/background-tasks/): in-process background work and heavier alternatives.
- [BullMQ idempotent jobs](https://docs.bullmq.io/patterns/idempotent-jobs) and [retry settings](https://docs.bullmq.io/guide/retrying-failing-jobs): explicit attempts and backoff.
- [SQS standard at-least-once delivery](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html): duplicate handling.
- [AWS retry design](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/): bounded retry, timeout and load amplification.

Verify version and configured adapter before relying on any default.
