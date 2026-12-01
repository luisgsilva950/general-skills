---
name: langchain-engineering
description: >
  Implement, diagnose and review Python LangChain and LangGraph applications,
  including agent loops, tools, graph state, middleware, structured output,
  persistence, streaming, retries and interrupts. Use for existing applications
  or explicit framework evaluation. Inspect installed versions before selecting
  APIs. Do not introduce LangChain into unrelated Python or LLM code by default.
---

# LangChain and LangGraph engineering

Work from the actual application, dependency versions and execution model.
Explain findings in the user's language. Load [practices](references/practices.md)
for primary sources and targeted pitfalls. Use [evaluation cases](evals/cases.json)
only when explicitly evaluating this skill, not as answers to a live task.

## Identify the implementation

1. Read project guidance, dependency declarations, lockfiles and relevant imports.
2. Identify Python, LangChain, LangGraph, core and provider-package versions.
3. Determine whether the application uses a direct model call, agent or custom graph.
4. Locate state definitions, tools, persistence, middleware and streaming consumers.
5. Establish the behavior to change and the existing behavior to preserve.

Distinguish a maintenance task from an authorized migration. Do not mix v0 and v1
examples or replace an architecture merely because current quickstarts differ.
Consult documentation matching the installed API before introducing parameters.

## Select the smallest sufficient control model

- Use a direct model operation when the requested contract needs only that operation.
- For a compatible v1 application needing the standard agent loop, evaluate `create_agent`.
- Use explicit graph control when the task needs defined state transitions or routing.
- Preserve existing choices unless a concrete requirement justifies changing them.
- Define termination, bounded work and failure handling alongside the happy path.

Avoid treating framework choice as a substitute for stating the application's contract.

## Specify tool boundaries

Define each tool's purpose, typed input, output shape, errors and external effects.
Keep descriptions concise and useful for selecting the tool correctly.
Distinguish data selected by the model from trusted execution context and identity.
Enforce authorization in application code at the operation boundary.

Return distinguishable success, partial-result and failure outcomes when relevant.
Validate model-supplied arguments before effects. Preserve provenance and coverage
for data retrieval rather than presenting truncated results as complete.
When retrying an effectful tool, establish idempotency or an appropriate recovery path.

## Model state and persistence

Identify state fields, update semantics and reducers before changing graph behavior.
Separate transient runtime context, thread state and cross-thread application data.
Use a checkpointer for thread-scoped graph state and a store for appropriate data
outside that state. Define ownership and access for both.

Use stable, correctly scoped thread identities. Verify authorization during resume,
state reads and writes; a thread identifier alone is not an authorization boundary.
Choose durable storage when recovery across process restarts is required.
Do not describe an in-memory saver or store as process-independent persistence.

## Review re-execution before effects

A retry or resume may rerun node code. Trace the precise boundary in the target version.
List external effects that occur before a checkpoint or interrupt.
Do not infer exactly-once external behavior from successful checkpointing.

Use an idempotency key reproducible from already durable state when the destination
supports it. Generating a key immediately before an effect and returning it afterward
can lose that key if the process fails before the state becomes durable.
Treat a missing acknowledgement as an unknown outcome; reconcile when necessary.

Keep interrupt payloads serializable and interrupt ordering stable.
Do not catch an interrupt's control exception as an ordinary application failure.
Inspect work before an interrupt because it may run again on resume.

## Apply middleware and output contracts

Use middleware or the supported equivalent for the installed version when controlling
model calls, tool errors, context construction, limits or observability.
Do not assert a hook exists merely because it appears in a different version's example.

For structured output, check schema type, strategy, model and provider compatibility.
Verify whether tool calling and the chosen structured-output mode can coexist.
Validate business meaning separately from the schema's shape.
Handle invalid output and bounded correction attempts without concealing failure.

## Verify execution and presentation

1. Exercise the relevant tool path and final outcome with controlled inputs.
2. Include a tool failure or malformed result when the change affects error handling.
3. Test resume or retry when persistence or external effects change.
4. Verify state and thread isolation when identity or memory behavior changes.
5. Check event consumers when migration changes streaming shape or node names.
6. Distinguish streaming deltas, accumulated messages and persisted final state.
7. Record whether evidence used fixtures, a local graph or a live provider integration.
8. Broaden evaluation only to address a concrete risk or required project gate.

Use traces of inputs, tool outcomes, state transitions and stop reasons to investigate.
Do not treat a fluent final response as proof that an operation succeeded.

## Report and finish

Report the version-specific mechanism, changes, preserved contracts, checks executed
and remaining limitations. For a migration, include compatibility and rollout concerns
proportional to its scope. Finish with verified behavior or a clearly bounded diagnosis.
Do not add a framework, hosted service or automatic upgrade outside the requested work.

Read [worked examples](references/worked-examples.md) for concrete boundary decisions and focused verification scenarios.
