# Ruby practices and source map

> **Scope and safety:** Examples explain engineering decisions; they do not grant authority to execute them. Complete requested implementation and relevant verification within the user's current scope and actual permissions. Inspect effects before running commands, preserve existing work, and avoid deletion, data loss, secret exposure, or service disruption. Report observed results separately from checks that remain unexecuted.

Reviewed: 2026-11-30. Original synthesis. The versioned links below illustrate verified behavior; select the documentation version matching the project's runtime before applying APIs or syntax.

## Environment before syntax

Read the declared and effective Ruby versions, engine, Bundler environment, and lockfile. A missing method may come from the wrong interpreter, an unrequired library, a different gem version, or a framework extension absent from plain Ruby. Identify which case holds before proposing a code change.

Source: [RubyGems dependency management](https://guides.rubygems.org/dependency_management/). The lockfile captures resolved dependency choices; dependency changes should be deliberate and scoped.

## Interfaces and dispatch

Treat positional values, keywords, and blocks as separate parts of an interface. When a wrapper fails, inspect the wrapper and callee signatures rather than converting every argument into a hash. Existing method metadata can identify ownership, parameters, and source location. Inspect source or captured metadata first; check boot and load effects before collecting runtime metadata in a scoped environment.

Sources:

- [Ruby 3.4 method definitions](https://docs.ruby-lang.org/en/3.4/syntax/methods_rdoc.html).
- [Ruby 3.4 Method](https://docs.ruby-lang.org/en/3.4/Method.html).

## State and collections

A hash default object is reused for missing keys. Mutating an array supplied to `Hash.new` therefore affects later missing-key reads. A default block can allocate and assign independent per-key collections; synchronization is still a separate question when several workers can initialize the same key.

Check ownership before mutating shared input and inspect nested objects before calling a structure immutable. A cached false value can be valid data; memoization must distinguish it from an uninitialized slot when that matters.

Sources:

- [Ruby 3.4 Hash](https://docs.ruby-lang.org/en/3.4/Hash.html), defaults, default procs, and key behavior.
- [Ruby 3.4 Object](https://docs.ruby-lang.org/en/3.4/Object.html), copying and freezing. Verify this page before relying on exact behavior not covered by the active task's source.

## Error boundaries

A bare rescue handles `StandardError` subclasses, not all exceptions. Choose the boundary that can recover meaningfully. Preserve failures and cleanup rather than returning a misleading empty collection. Keep retry scope explicit because execution restarts at the protected region.

Source: [Ruby 3.4 exception handling](https://docs.ruby-lang.org/en/3.4/syntax/exceptions_rdoc.html).

## Concurrency and context

Inspect state ownership and resource limits before adding workers. Thread completion and failures need a collection path. Ruby's `Thread#[]` storage is local to the current fiber, while thread-variable methods address thread-wide state; this distinction matters when request context crosses fibers. Verify the framework's context and connection wrappers rather than assuming propagation.

Source: [Ruby 3.4 Thread](https://docs.ruby-lang.org/en/3.4/Thread.html), fiber/thread local state and exception propagation.

## Testing without framework confusion

Identify the actual framework and extensions. A Rails helper may add assertions absent in standalone Minitest, and test-unit and Minitest expose overlapping but different interfaces. Inspect the project's selection commands and lifecycle hooks instead of transplanting examples from another framework. Use the existing runner for focused verification once its setup and hooks are understood to be safe for the task.

Source: [Minitest documentation](https://docs.seattlerb.org/minitest/). Confirm installed-version behavior for any assertion or CLI flag before introducing it.

## Public skill inspiration

Reviewed [st0012/ruby-skills](https://github.com/st0012/ruby-skills), particularly [ruby-resource-map](https://github.com/st0012/ruby-skills/blob/master/plugins/ruby-skills/skills/ruby-resource-map/SKILL.md) and [ruby-test-frameworks](https://github.com/st0012/ruby-skills/blob/master/plugins/ruby-skills/skills/ruby-test-frameworks/SKILL.md). Its [LICENSE](https://github.com/st0012/ruby-skills/blob/master/LICENSE) is MIT, copyright 2025 Stan Lo.

Adopted the design lessons of runtime-aware documentation and explicit test-framework identification. No upstream text, assertion matrix, installer, or shell hook was copied. Verify upstream facts against primary runtime/framework documentation before expanding this reference.
