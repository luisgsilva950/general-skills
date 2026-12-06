# Python practices and sources

> **Scope and safety:** Examples explain engineering decisions; they do not grant authority to execute them. Complete requested implementation and relevant verification within the user's current scope and actual permissions. Inspect effects before running commands, preserve existing work, and avoid deletion, data loss, secret exposure, or service disruption. Report observed results separately from checks that remain unexecuted.

Reviewed: 2026-11-30. Use documentation for the project's Python and package versions.
This reference is an original synthesis. It is not a replacement for local guidance.

## Contents

- [Environment and packaging](#environment-and-packaging)
- [Boundaries and lifetime](#boundaries-and-lifetime)
- [Validation and error adaptation](#reuse-validation-and-adapt-errors-deliberately)
- [Async reasoning](#async-reasoning)
- [Verification choices](#verification-choices)
- [Primary sources](#primary-sources)
- [Source use](#source-use)

## Environment and packaging

Inspect the actual executable, interpreter requirement, dependency declarations,
lockfile and CI entry point. A virtual environment isolates an interpreter's packages;
create a new isolated environment from the declared configuration when needed, preserving existing environments and source artifacts.
Keep the current manager and backend unless migration is requested or necessary.

`pyproject.toml` contains multiple kinds of configuration. Read the project's actual
build, dependency and tool tables rather than assuming a single packaging convention.
For import failures, compare the imported module location with the installed package.
A checkout can make undeclared files importable and conceal distribution mistakes.

Example: if a module imports only from the repository root, inspect what the build
includes and installed-artifact results before changing paths or packaging. Inspect build/install hooks before a scoped reproduction; avoid arbitrary `sys.path` changes.

## Boundaries and lifetime

Python does not automatically enforce function or variable type annotations.
A typed payload still needs appropriate validation when received from external input.
Separate static compatibility, runtime shape validation and domain constraints.

Use context managers to define ownership and cleanup. A context manager that catches
an exception and exits normally can unintentionally tell the caller it was handled.
If the intent was only logging, preserve the failure after logging and cleanup.

## Reuse validation and adapt errors deliberately

Reviewed: 2026-12-06. Inspect the dependency's behavior in the supported versions
before proposing another parser, shape check, or conversion validator. Trace every
relevant caller: a handler around a factory cannot translate a conversion that fails
earlier in its caller. Keep necessary normalization, and preserve existing failure
precedence and consumption of one-shot inputs when proposing a different boundary.

Translate a recognized dependency failure only when the public contract needs a
different error. Prefer a documented exception type or code, preserve the original
cause with `raise ... from error`, and propagate unrelated failures unchanged. If
classification needs message text, document the supported evidence and what happens
when the text changes. Do not infer message stability from a broad `ValueError` contract.

Keep domain constraints separate from parser or array-shape validity. A rectangular
numeric array does not establish a geographic range, and valid JSON does not establish
an application's required fields. Required coordinate indices or structured diagnostic
fields can also justify additional validation or diagnosis. Judge the proposed change
against these requirements, not the number of lines removed.

## Async reasoning

An event-loop task runs until it yields control; a blocking call inside a coroutine
can prevent unrelated work on the same loop from progressing. Locate that call before
choosing an async client, thread handoff or different execution boundary.

`asyncio.to_thread` is primarily useful for blocking I/O. CPU behavior depends on the
runtime and extensions. Bound concurrent work instead of assuming unbounded fan-out
improves throughput. Check cancellation and cleanup at both task and resource levels.

When cancellation is explicitly caught, usually clean up and re-raise it. Check the
minimum Python version before copying newer task-group or timeout APIs into a project.

## Verification choices

Inspect the project's test configuration and results, then verify the observed
failure and important contracts, not the number or order of internal helper calls
unless those are part of the contract. For a distribution fix, use a safe isolated
installation check outside the checkout when available; report a concrete blocker otherwise.
Do not claim an integration passed when only a stubbed dependency was exercised.

## Primary sources

1. [Python: virtual environments](https://docs.python.org/3/library/venv.html)
   — isolation, lifetime and recreation of environments.
2. [PyPA: writing pyproject.toml](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/)
   — packaging metadata, build requirements and tool-specific configuration.
3. [PyPA: src layout versus flat layout](https://packaging.python.org/en/latest/discussions/src-layout-vs-flat-layout/)
   — installation and import-path differences.
4. [Python: typing](https://docs.python.org/3/library/typing.html)
   — static annotations and their runtime limitations.
5. [Python: contextlib](https://docs.python.org/3/library/contextlib.html)
   — resource cleanup and exception propagation in context managers.
6. [Python: developing with asyncio](https://docs.python.org/3/library/asyncio-dev.html)
   — loop behavior, blocking operations and diagnostic facilities.
7. [Python: coroutines and tasks](https://docs.python.org/3/library/asyncio-task.html)
   — cancellation, task ownership and thread handoff; verify version-specific APIs.
8. [pytest: good integration practices](https://docs.pytest.org/en/stable/explanation/goodpractices.html)
   — isolated environments and testing installed packages.
9. [Python 3.12: exception context](https://docs.python.org/3.12/library/exceptions.html#exception-context)
   — explicit causes when translating exceptions; preserve the underlying failure.
10. [NumPy 1.24 release notes](https://numpy.org/doc/1.26/release/1.24.0-notes.html#expired-deprecations)
    — ragged array creation raises `ValueError` unless `dtype=object` is specified;
    this does not promise stable diagnostic wording.
11. [Python 3.12: JSON decoding](https://docs.python.org/3.12/library/json.html)
    — a dedicated syntax exception is distinct from application-level validation.

## Source use

Use these primary sources to verify applicable behavior. Do not infer that the version
currently served at `/3/` is installed locally. No third-party Python skill or installer
is bundled here; the workflow and examples were authored for this skill.
