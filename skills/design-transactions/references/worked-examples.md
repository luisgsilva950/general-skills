# Worked transaction decisions

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed 2026-11-30. These are original design examples, not executed database tests. Adapt schema, authorization, syntax and transaction behavior to the project's versions. Examples deliberately expose assumptions instead of supplying a universal transaction wrapper.

## Contents

- [Choose a mechanism for one invariant](#choose-a-mechanism-for-one-invariant)
- [Reserve inventory without a stale read](#reserve-inventory-without-a-stale-read)
- [Commit and publication are separate outcomes](#commit-and-publication-are-separate-outcomes)
- [Persist an intent when loss is unacceptable](#persist-an-intent-when-loss-is-unacceptable)
- [Plan a meaningful failure schedule](#plan-a-meaningful-failure-schedule)
- [Map the boundary to the stack](#map-the-boundary-to-the-stack)

## Choose a mechanism for one invariant

Write the property before naming an architectural pattern.

| Required property | First mechanism to evaluate | What it does not establish |
| --- | --- | --- |
| A required value is present and nonnegative | `NOT NULL` and a row-local check constraint | A relationship involving a changing total across many rows |
| A business key is unique within a tenant | Composite unique constraint with deliberate null semantics | The caller's permission to operate on that tenant |
| A counter changes only when capacity remains | Atomic conditional update | Atomicity with a second write outside that transaction |
| Several dependent records change together | One database transaction | Atomicity with another connection or HTTP request |
| A decision depends on mutable records | Appropriate locking, optimistic check or stronger isolation | Freedom from contention, retries or a poor lock order |
| An external action must eventually be attempted after commit | Durable intent plus recovery, or verified atomic enqueue | Exactly one external effect without further cooperation |

Prefer the mechanism whose contract directly states the property. Do not add a generic `TransactionManager`, repository abstraction or distributed coordinator merely to wrap an existing ORM block.

PostgreSQL checks can admit null values unless presence is separately constrained; cross-row requirements need a suitable mechanism rather than a check that reads arbitrary other rows. See [constraints](https://www.postgresql.org/docs/current/ddl-constraints.html). This is a schema property, not a reason to build a validation framework.

## Reserve inventory without a stale read

Assume one inventory row per item and a positive requested quantity. The authorized item has already been resolved. A read-then-write implementation can allow two requests to decide using the same available stock.

For PostgreSQL, adapt the following bound-parameter statement to the actual schema and authorized task; the example itself is not execution authority:

```sql
UPDATE inventory
SET available = available - $2
WHERE item_id = $1
  AND $2 > 0
  AND available >= $2
RETURNING item_id, available;
```

Define the zero-row result: reject a nonpositive quantity before this operation, then distinguish unavailable inventory from a missing item only if the API needs that distinction. Never treat zero changed rows as success. Assume `available` is non-null and the schema protects it from becoming negative.

For this single-row predicate, the conditional update can be simpler than application-managed locks. PostgreSQL's Read Committed update behavior includes rechecking a changed target row; consult the [versioned isolation documentation](https://www.postgresql.org/docs/18/transaction-iso.html). Do not generalize that behavior into safety for every multi-row decision.

If the proposed application operation also creates a reservation, its two writes must share one transaction and raise on failure so they roll back together. The example defines the application contract; the current task and actual permissions determine where implementation and verification are authorized. If a domain method must inspect several attributes before the change, a Rails row lock may make the rule easier to express. The following is schematic Ruby, with application-specific exceptions and associations:

```ruby
Inventory.transaction do
  inventory = Inventory.lock.find(inventory_id)
  raise InvalidQuantity unless quantity.positive?
  raise InsufficientStock if inventory.available < quantity

  inventory.update!(available: inventory.available - quantity)
  inventory.reservations.create!(order_id: order_id, quantity: quantity)
end
```

Choose one clear approach for the rule. The snippet assumes both models use the same transactional connection and that authorization and repeat-request handling have been addressed. It does not by itself make retrying a successful reservation safe. Add a stable reservation key and a unique constraint when repeated requests must represent one reservation.

For a transfer involving two rows, use deterministic lock acquisition and complete business-rule checking before either change. A review-only request does not authorize transfers; verify an implementation with controlled data in the authorized test environment. If that adds needless complexity for the actual requirement, choose another representation. Lock ordering reduces one source of deadlocks; it is not a universal proof that deadlocks cannot occur. See [explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html).

## Commit and publication are separate outcomes

Consider `confirm order → commit → enqueue receipt job`.

| Failure window | Business row | Job publication | Required response |
| --- | --- | --- | --- |
| Before commit | Not confirmed | Must not be relied upon | Roll back and report failure |
| After commit, before publish | Confirmed | Missing | Recover from durable evidence if loss is unacceptable |
| Publish accepted, response lost | Confirmed | Unknown to publisher | Reconcile or retry with the same logical identity |
| Effect succeeds, worker dies before acknowledgment | Confirmed | May be redelivered | Avoid repeating the business effect or reconcile it |

`after_commit` and Django `on_commit` are useful ordering tools. They do not persist the intention to publish across the second row of this table. A callback test that asserts an enqueue call cannot demonstrate recovery from that window.

Two databases on the same PostgreSQL server are different transactional resources. Two connections to the same database also do not automatically share a transaction. A queue model using another connection pool needs explicit examination, even when both configurations contain the same database name. Rails documents its [connection-scoped transaction boundary](https://api.rubyonrails.org/classes/ActiveRecord/Transactions/ClassMethods.html).

## Persist an intent when loss is unacceptable

Assume an order can be confirmed once, and confirmation must eventually trigger a receipt attempt. An outbox can be one ordinary table in the existing database, with a periodic dispatcher in the existing worker runtime. It need not introduce a new service or broker.

Schematic Rails example to adapt after inspecting the actual models, constraints and transaction boundary:

```ruby
Order.transaction do
  order = Order.lock.find(order_id)

  if order.draft?
    order.update!(state: "confirmed")
    DeliveryIntent.create!(
      operation_key: "order/#{order.id}/confirmation/v1",
      topic: "send_order_receipt",
      payload: { order_id: order.id }
    )
  end
end
```

The example requires `Order` and `DeliveryIntent` to participate in the exact same transaction, a unique operation key, and a contract for orders in other states. The key identifies the business operation, not a worker attempt. If an order can be reconfirmed, include a durable confirmation identity; changing `v1` on every retry would defeat deduplication. Choose snapshot data or a record ID according to whether the receipt describes confirmation-time or execution-time facts.

Specify or implement the rest of the application design before calling the feature durable. These dispatcher responsibilities guide the authorized implementation:

1. Discover unhandled intent records after restarts. An optional after-commit wake-up may reduce latency; periodic discovery must recover missed wake-ups.
2. Claim work with a bounded lease or another concurrency mechanism appropriate to the adapter. Define recovery when the claimant disappears.
3. Publish or perform the effect. Preserve the logical key across attempts and use downstream idempotency when the provider supports the required scope and retention.
4. Record progress only after the corresponding acknowledgment. A crash after publication and before recording progress can cause another publication.
5. Retain sufficient evidence to investigate unknown outcomes and deliberately replay failed work.

If the contract only requires best-effort telemetry, this machinery may be unnecessary. If the existing queue can participate in the same supported transaction, evaluate that simpler implementation, verify enqueue deferral settings, and document the coupling. See the installed-version equivalent of [Active Job transactional integrity](https://guides.rubyonrails.org/active_job_basics.html#transactional-integrity-on-jobs).

## Plan a meaningful failure schedule

A meaningful inventory test uses two independent database connections against one remaining unit, coordinates overlapping checks, and expects only one reservation with no negative stock. A sequential request test cannot expose this race. Use the actual database engine where locking semantics matter. Run the bounded case in the authorized test environment after inspecting fixture and cleanup effects; do not risk existing data.

For durable dispatch, exercise controlled failure windows immediately after business commit/before publication and after provider acceptance/before local success recording when safe and authorized. Verify eventual discovery and provider reconciliation rather than queue length alone. Use controlled provider effects and keep live service operations outside a local test request.

Classify results as design review, simulation or executed integration evidence and identify their provenance. If provider evidence is mocked, leave its live idempotency semantics unverified. Report checks actually run separately from unexecuted scenarios.

## Map the boundary to the stack

- **Rails/Ruby:** inspect Active Record connection routing, locking and transaction callbacks, then Active Job and Solid Queue configuration. Nested blocks and savepoints do not create a distributed transaction.
- **Django:** inspect [`transaction.atomic` and `on_commit`](https://docs.djangoproject.com/en/6.0/topics/db/transactions/), the database alias and supported locking behavior. Scope exception handling so failed transactions are exited before recovery work.
- **SQLAlchemy:** use the application's [`Session.begin` or `AsyncSession.begin`](https://docs.sqlalchemy.org/en/20/orm/session_transaction.html) ownership boundary. Keep a session with its concurrency unit; do not make one mutable session a global service.
- **Node/TypeScript:** with [node-postgres](https://node-postgres.com/features/transactions), ensure the application checks out one client, uses it for every transaction statement and releases it. Separate `pool.query` calls are not a substitute.
- **All stacks:** write down which effect remains outside the database transaction. A shared helper should clarify this boundary, not conceal it.
