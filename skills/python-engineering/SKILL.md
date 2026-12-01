---
name: python-engineering
description: >
  Implement, diagnose and review Python applications and packages using the
  project's actual interpreter, dependencies, import layout and test tooling.
  Use for Python runtime errors, packaging or import failures, async behavior,
  resource lifetime, type boundaries and maintainable implementation. Do not
  activate merely because Python is an incidental calculator for another task.
---

# Python engineering

Deliver a compatible, observable change or an evidence-backed diagnosis.
Write explanations in the user's language and follow the project's conventions.
Load [practices](references/practices.md) for targeted pitfalls and primary sources.
Use [evaluation cases](evals/cases.json) when evaluating this skill separately.

## Establish the environment

1. Inspect the interpreter requirement and the interpreter actually executing the code.
2. Read project guidance, `pyproject.toml`, relevant lockfiles and CI commands.
3. Identify the existing dependency manager, build backend and package layout.
4. Identify the installed versions relevant to the task; use their documentation.
5. Preserve the current toolchain unless changing it is part of the requested work.

Do not infer installed versions from an unbounded dependency requirement.
Do not install a second package manager or upgrade dependencies merely to fit an example.
Treat virtual environments as recreatable execution environments, not source artifacts.

## Define the task

- State the observable behavior, expected result and important constraints.
- Identify the smallest relevant entry point and reproduction.
- Classify the work as application logic, package/import behavior, external I/O,
  asynchronous execution, data validation or another concrete concern.
- Separate a confirmed failure from a hypothesis about its cause.
- Set the verification needed to distinguish the proposed explanation or change.

## Follow execution and imports

Trace caller, data conversion, dependency boundary, side effect and returned result.
Inspect where modules are loaded from when behavior differs across environments.
Distinguish a checkout import from the installed distribution and its entry points.
Check packaging configuration and included resources before changing import paths.

For an installation-only failure, reproduce using the built or installed package
outside the directory that may mask the error. Avoid arbitrary `sys.path` changes.
Do not restructure a working layout unless that change addresses the actual task.

## Choose concurrency deliberately

- Check whether each operation blocks, awaits I/O or consumes CPU.
- Remember that declaring `async def` does not make its callees non-blocking.
- Prefer an appropriate async client when the project already supports that model.
- Consider a thread for compatible blocking I/O; verify its resource ownership.
- Do not promise CPU parallelism from threads without checking the runtime and workload.
- Bound fan-out according to connection pools, downstream limits and workload.
- Check the target Python version before selecting structured-concurrency APIs.
- Track task ownership; avoid orphan tasks whose errors or cleanup are lost.

When applying a timeout, distinguish stopping the await from stopping an external
operation. Assess the underlying client's cancellation and side-effect behavior.

## Preserve resource and error semantics

Use context managers or an equivalent explicit lifetime for files, clients,
connections, locks and temporary resources. Ensure cleanup on failure paths.
Use `try/finally` when cleanup must happen irrespective of success.

Catch specific errors when recovery is meaningful. If catching only to log or
clean up, propagate the failure. Avoid converting an unknown failure into success.
Preserve exception context when translating an error across an abstraction boundary.
If explicitly catching `asyncio.CancelledError`, normally propagate it after cleanup.
Do not suppress cancellation to make a task appear successful.

## Validate the right boundary

Treat type annotations as a static contract, not runtime validation of external data.
Use existing validation tools at boundaries where untrusted or malformed input enters.
Distinguish missing values, explicit null values and valid false-like values.
Prefer explicit contracts over scattered coercion that hides invalid input.
Keep domain validation separate from serialization and transport where useful.

## Implement and verify

1. Make the smallest coherent change that satisfies the contract.
2. Follow existing style, error conventions and public interfaces.
3. Run focused checks with the project's interpreter and configured tooling.
4. For a bug fix, verify the failing behavior and the behavior that must remain valid.
5. For concurrency or resource changes, verify the relevant failure and cleanup path.
6. For packaging changes, verify an installed artifact when that is the concrete risk.
7. Broaden checks only for a remaining risk or an existing project gate.

Do not add tests that merely restate implementation details. Do not introduce
frameworks, full async rewrites or new lint rules as incidental cleanup.

## Report the outcome

Include the conclusion, relevant versions, changed behavior, evidence of checks,
and any remaining limitation. Distinguish executed checks from proposed checks.
For a diagnosis without execution access, report the strongest supported mechanism
and the smallest additional observation needed to discriminate remaining hypotheses.

## Completion

Finish when the relevant contract is satisfied and sufficiently verified, or when
an explicit access or evidence gap prevents a firmer conclusion. Record that gap
without claiming execution or correctness that was not demonstrated.

Read [worked examples](references/worked-examples.md) when choosing a concrete implementation or investigating the illustrated failure modes.
