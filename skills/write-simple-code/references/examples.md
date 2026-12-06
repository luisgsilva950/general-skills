# Worked examples

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

These examples are original illustrations. They show decision criteria, not mandatory architecture. Adapt names, types, failure behavior, and tests to the application. The Ruby snippets were reviewed statically; no Ruby runtime was available in the authoring environment.

## Contents

1. Separate workflows with different reasons to change
2. Introduce an object for a concrete invariant
3. Keep behavior on an existing Rails model
4. Choose a collaborator only when its role exists
5. Apply the same reasoning to React and Python
6. Compare a useful refactoring with a cosmetic one

## 1. Separate workflows with different reasons to change

Suppose customer exports and operational audit exports both start as CSV files. Customer exports must contain only customer-visible fields. Operational exports serve a separate authorized workflow and contain different columns and records.

A premature common interface might look like this:

```ruby
export_csv(rows,
  internal: true,
  include_private_columns: true,
  redact_contact_details: false,
  include_deleted: true,
  spreadsheet_safe: false)
```

The flags mix product policy, data selection, and encoding. If callers must coordinate these switches to avoid leaking a column, hiding everything in one helper has made the boundary harder to assess.

Prefer separate domain entry points and explicit column selection:

```ruby
require "csv"

def customer_orders_csv(authorized_orders)
  CSV.generate do |csv|
    csv << ["Order", "Status"]
    authorized_orders.each do |order|
      csv << [order.public_reference, order.status]
    end
  end
end

def audit_orders_csv(authorized_orders)
  CSV.generate do |csv|
    csv << ["Order", "Status", "Created at"]
    authorized_orders.each do |order|
      csv << [order.public_reference, order.status, order.created_at.iso8601]
    end
  end
end
```

The repeated CSV loop is cheap. The two column policies stay independently readable. The parameter name documents a precondition; it does not enforce authorization. The server-side caller must actually scope and authorize the records for the chosen endpoint. Do not move that decision into a flag clients control.

The illustration assumes the selected cell values are controlled identifiers, enumerated statuses, and server-generated timestamps. For untrusted free text destined for spreadsheet software, define and apply a tested spreadsheet-safety policy; CSV quoting alone is not such a policy. Share that encoding rule if both exports need it, rather than independently inventing two sanitizers.

Extract a shared export pipeline only if actual common lifecycle behavior becomes substantial and stable. Do not add a base exporter, registration system, reflection, or configurable column DSL for these two short methods.

## 2. Introduce an object for a concrete invariant

An application accepts reservation windows as nonnegative integer minute offsets within a day. Every window must have an end after its start. The representation is deliberately small: it is not a timezone or calendar abstraction.

```ruby
class ReservationWindow
  attr_reader :starts_at, :ends_at

  def initialize(starts_at:, ends_at:)
    unless starts_at.is_a?(Integer) && ends_at.is_a?(Integer)
      raise ArgumentError, "minute offsets must be integers"
    end
    unless 0 <= starts_at && starts_at < ends_at && ends_at <= 1_440
      raise ArgumentError, "window must be ordered and within one day"
    end

    @starts_at = starts_at
    @ends_at = ends_at
    freeze
  end

  def overlaps?(other)
    starts_at < other.ends_at && other.starts_at < ends_at
  end
end
```

This object has a clear purpose even with one current caller: it owns a valid interval and the shared meaning of overlap. Its half-open semantics make adjacent windows non-overlapping. Its immutable integer state makes accidental mutation harder. There is no abstract base class, registry, or validation framework.

Important behavioral examples include a normal overlap, adjacent windows, an equal start and end, invalid types, and an interval beyond the day. Document that `other` must supply a valid compatible window. Do not expand the interface with hypothetical calendar conversion, recurrence, persistence, or serialization.

Object validity does not make concurrent reservation writes safe. If reservations are stored and overlapping writes must be prevented, enforce the persistence invariant using the database and transaction strategy appropriate to the system. Do not mistake local object encapsulation for cross-request concurrency control.

## 3. Keep behavior on an existing Rails model

For a simple article publishing feature, suppose the required behavior is a single timestamp update and the project already has an `Article` Active Record model. A controller that calls `PublishArticleService`, which only forwards to `ArticleRepository` and then to `Article#update!`, usually needs a reason beyond naming conventions.

A direct model operation can express the behavior:

```ruby
class Article < ApplicationRecord
  def publish!
    update!(published_at: Time.current)
  end
end
```

The authenticated controller still authorizes the particular article before invoking the method. The domain method does not become authorization merely by moving it to the model. If repeated publishing must preserve the first timestamp, require expected version matching, or emit a durable event, model those actual requirements explicitly; the snippet does not supply them.

A dedicated operation may become useful if publishing coordinates multiple records, owns a meaningful transaction, produces an audit record, or has a substantial integration contract. Name it for publishing, document its outcome, and keep the responsibility coherent. Do not introduce a generic `BaseService.call` hierarchy just because the operation uses a class.

A concern might organize a larger set of cohesive publishing methods. Use it when organization helps; do not assume moving unchanged methods to a second file has separated their dependencies.

## 4. Choose a collaborator only when its role exists

If there is one small formatting decision, this is often sufficient:

```ruby
def label_for(status)
  case status
  when :queued then "Queued"
  when :complete then "Complete"
  else "Unknown"
  end
end
```

Do not create a class per status simply to eliminate `case`. A stable lookup table may also fit. Choose based on behavior and the application's internationalization requirements.

Now suppose an importer already accepts two actual source formats with different parsing behavior, but the rest of the application needs one normalized row contract. A reader role can be useful:

```ruby
class ImportPreview
  def initialize(reader:)
    @reader = reader
  end

  def rows
    @reader.rows.map { |row| { reference: row.reference, title: row.title } }
  end
end
```

The meaningful contract is normalized rows, including the specified encoding and error behavior. The source-specific readers may hide their parsing details. Construct the concrete reader at the input boundary and pass it directly. Do not require a service locator, auto-discovery, inheritance, or a YAML plugin manifest for two concrete implementations.

If this wrapper simply forwards an identical `rows` method and provides no stable contract, normalization, or preview behavior, call the reader directly. An object should survive the purpose test even after it receives a convincing name.

Check the real parsing contract with representative input and failures when implementing the change; any fakes must preserve that contract. Inspect parser and fixture effects before running focused tests. A mock returning an invented shape cannot prove the actual parser fits.

## 5. Apply the same reasoning to React and Python

**React:** Two forms with different validation and submission behavior may share a real `TextField` visual contract while keeping their state and submit handlers separate. That is a small useful abstraction. A universal `FormEngine` with a bespoke schema, plugin registry, mode switches, and custom event system is a much larger commitment; require evidence that existing forms need it. A custom hook is appropriate for repeated behavior with a coherent state/lifecycle contract, not merely a place to hide a long effect.

**Python:** Keep a stateless transformation as a function when that tells the truth about its behavior. Introduce a class when it owns state, invariants, resources, or a role that actually varies. Passing a clock or transport as an ordinary argument can provide a useful seam without a framework container. A dataclass does not validate all runtime inputs merely because it has type annotations.

**Across both:** The goal is readable local reasoning. Copying two small view fragments may be cheaper than making them artificially interchangeable. Copying a critical shared access rule or an already-supported protocol implementation may be far more costly than using a good abstraction.

## 6. Compare a useful refactoring with a cosmetic one

A useful change can say:

- The proposed export policies have separate entry points, so an audit-column change would not share the customer export's column selection.
- The interval object prevents reversed windows and defines whether adjacent windows overlap.
- The proposed publishing design has one domain entry point instead of three forwarding layers; its authorization and persistence checks must remain at their real boundaries.

A cosmetic justification says only that code moved into more files, a class became shorter, every class now has an interface, or duplication dropped below a linter threshold. Those facts can accompany a good change, but do not establish its value.

Preserve existing useful abstractions. Do not replace a working framework or standard-library API with hand-written duplication to prove simplicity. Reuse carries value when its contract already matches the problem.
