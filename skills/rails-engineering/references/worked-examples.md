# Rails: worked decisions

> **Read-only reference:** All implementation examples and operational procedures below are design material for proposals in the response. Inspect existing evidence only. Do not execute examples, change files or resources, run tests/profilers, invoke models or tools with effects, or apply migrations. Any runtime verification described here is an unexecuted operator plan.

Reviewed: 2026-11-30. Original examples. Adapt model names, authorization and APIs to the installed application; these snippets are explanatory and have not been run against its database.

## Preserve the meaning of a filtered aggregate

Suppose an endpoint returns the first 20 authors with published posts and each author's count of published posts. Calling `author.posts.where(published: true).count` in a loop creates repeated aggregate work. Replacing that expression with `author.posts.size` can count the wrong set.

One straightforward option separates eligibility from the aggregate:

```ruby
authors = Author.joins(:posts)
  .where(posts: { published: true })
  .distinct.order(:id).limit(20).to_a

published_counts = Post.where(published: true, author_id: authors.map(&:id))
  .group(:author_id).count

rows = authors.map do |author|
  { name: author.name, published_posts: published_counts.fetch(author.id, 0) }
end
```

Apply the application's authorized author scope before selection. Check whether post visibility also needs a scope. Inspect retained generated SQL rather than assuming a query count from the Ruby surface; do not evaluate the relation to collect new SQL. For a small page, the two query shapes may be easier to understand than a large joined projection. For a different workload, an aggregate join may be better.

These statements can observe different committed states. If the endpoint requires a single consistent snapshot, investigate transaction isolation and the intended response contract; do not imply the two statements are one snapshot. Include authors with no posts, unpublished posts, several published posts, and page boundaries in verification.

## Give a domain transition a clear home

If approval belongs to a persisted document and requires one row's current status, an explicit model method can be sufficient. This is a non-executed design example: do not call it, acquire its lock, or update a record during review:

```ruby
def approve!
  with_lock do
    if approved?
      false
    else
      raise InvalidTransition unless draft?
      update!(status: "approved")
      true
    end
  end
end
```

Define `InvalidTransition` as an application error and establish how the caller handles it. The contract here returns `false` for a repeated approval; preserve an existing API's contract if it differs. The example assumes a persisted record and supported pessimistic locking. Authorize the actor using the real policy; a domain method's existence does not grant permission to invoke it.

This object owns a state transition. It does not need a service and repository that merely forward the same call. A broader operation touching several aggregates may deserve a separate, specifically named workflow. A lock on this row does not serialize unrelated rows or remote services. Keep a network call out of the locked section unless the actual contract and timeout design justify it.

## Match validation and database enforcement

For a membership that must be unique within an account, application uniqueness validation can produce useful feedback, but two sessions can both pass it. A matching database uniqueness constraint is the enforcement boundary. Inspect nullability, existing duplicates, scopes and normalization before proposing the migration.

Do not add a concurrent index solely because a checklist says so. Determine table size, write traffic, adapter support and deployment constraints. If using PostgreSQL concurrent index creation, verify the migration's transaction configuration and failure/retry plan. A query object or application validator cannot replace this database rule.

## Propose the verification layer without executing it

| Change | Evidence that matters |
| --- | --- |
| Aggregate query | Same records, count meaning, ordering and pagination; representative SQL/timing |
| Approval transition | Permitted and forbidden transitions, repeat behavior, relevant concurrent writers |
| Unique membership | Database rejection from competing writes and useful application conflict handling |
| Job scheduling | Commit visibility, durable intent requirement, retries and actual backend configuration |

## Primary sources

- [Active Record Query Interface](https://guides.rubyonrails.org/active_record_querying.html)
- [Pessimistic locking](https://api.rubyonrails.org/classes/ActiveRecord/Locking/Pessimistic.html)
- [Active Record Validations](https://guides.rubyonrails.org/active_record_validations.html)
- [Active Record Migrations](https://guides.rubyonrails.org/active_record_migrations.html)
