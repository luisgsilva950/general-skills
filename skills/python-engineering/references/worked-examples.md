# Python: direct code and explicit boundaries

> **Scope and safety:** Examples explain engineering decisions; they do not grant authority to execute them. Complete requested implementation and relevant verification within the user's current scope and actual permissions. Inspect effects before running commands, preserve existing work, and avoid deletion, data loss, secret exposure, or service disruption. Report observed results separately from checks that remain unexecuted.

Reviewed: 2026-11-30. Original examples. Resolve language and dependency APIs against the running interpreter and installed packages.

## Validate external data before relying on annotations

An annotation describes a program contract; it does not make JSON values obey it. A narrow parser may be clearer than a new class hierarchy:

```python
def parse_quantity(payload: dict) -> int:
    quantity = payload.get("quantity")
    if type(quantity) is not int or quantity <= 0:
        raise ValueError("quantity must be a positive integer")
    return quantity
```

The exact-type check intentionally excludes booleans, which are integer subclasses in Python. This example assumes the outer value has already been validated as a mapping. Define whether coercion from strings is allowed; do not silently accept it by habit. If the application already uses a schema validator, reuse it rather than maintaining two validation policies. Keep authorization separate from input shape.

## Own the lifetime of a file

```python
import csv

def read_totals(path):
    with open(path, newline="", encoding="utf-8") as source:
        for row in csv.DictReader(source):
            yield int(row["total_cents"])
```

Here the generator owns an open file while it is being iterated. Exhausting it completes the context; a caller that stops early should close the generator explicitly when deterministic release matters. An alternative is to let the caller own the file and pass it into a parsing generator. Choose ownership deliberately instead of returning an iterator that outlives a closed file or relying on a particular runtime's garbage-collection timing.

For a small bounded file, returning a list from within a `with` block may be the simpler contract. For large input, streaming can reduce memory, but clarify partial results, malformed rows and cleanup.

## Choose concurrency from the actual work

| Work | Start with | Concrete reason to change |
| --- | --- | --- |
| Small command-line transformation | Sequential functions | Measurement shows the required completion time cannot be met |
| Several independent asynchronous network calls | Supported async client and bounded concurrency | Existing service is asynchronous and latency benefits are real |
| Blocking library in an async request path | Supported bridge or isolated worker after inspecting thread safety | It blocks the event loop and no async API is appropriate |
| Substantial CPU work | Measure algorithm and workload, then consider processes or a worker system | Parallel execution and operational cost are justified |

An `async def` declaration does not make a blocking call nonblocking. A semaphore around thousands of created tasks limits concurrent work but still creates thousands of tasks; for a large or unbounded stream, consider a bounded work queue or batches. Respect cancellation and always retrieve task outcomes. Check `TaskGroup` availability before recommending its syntax.

## Keep a collaborator simple

The following design example has a delivery effect. Verify its caller with a fake mailer and controlled order data; this example does not authorize a real message or production order.

```python
def send_receipt(order, mailer):
    message = render_receipt(order)
    return mailer.send(to=order.customer_email, body=message)
```

The mailer boundary has a purpose: it owns delivery behavior and can be substituted when verifying callers. It does not require a dependency-injection container, an abstract base class and a repository registry. Specify what `send` returns and which failures escape. Production delivery may need durable scheduling and idempotency; adding an interface alone provides neither.

## Primary sources

- [Typing](https://docs.python.org/3/library/typing.html)
- [Built-in types](https://docs.python.org/3/library/stdtypes.html)
- [Context managers and with](https://docs.python.org/3/reference/compound_stmts.html#the-with-statement)
- [Generator methods](https://docs.python.org/3/reference/expressions.html#generator-iterator-methods)
- [asyncio tasks](https://docs.python.org/3/library/asyncio-task.html)
