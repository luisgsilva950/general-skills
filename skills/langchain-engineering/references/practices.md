# LangChain and LangGraph practices

> **Read-only reference:** All implementation examples and operational procedures below are design material for proposals in the response. Inspect existing evidence only. Do not execute examples, change files or resources, run tests/profilers, invoke models or tools with effects, or apply migrations. Any runtime verification described here is an unexecuted operator plan.

Reviewed: 2026-11-30. Confirm installed package versions before using linked examples.
This reference is an original synthesis; public skills are inspiration, not dependencies.

## Version and architecture

Inventory `langchain`, `langchain-core`, `langgraph`, provider packages and Python.
In the v1 migration, agent construction, hooks, legacy imports and streaming identifiers
changed. A patch to an older application does not itself authorize a migration.
Use the version-matched guide to map actual incompatibilities rather than combining
current examples with historical imports.

For a standard compatible v1 agent, `create_agent` is an appropriate starting point.
A direct model call or explicit graph remains a distinct architectural decision.
Select by required behavior, state and control rather than a blanket framework rule.

## Tools and structured output

Define a tool's schema and operational contract separately. Document errors and partial
results that matter to the caller. Inject trusted identity through runtime mechanisms;
check it in application code rather than trusting an argument selected by the model.

Structured output has provider-native and tool-based strategies, with version and
provider constraints. Verify the actual combination, especially when tools are also
present. A structurally valid response can still violate domain rules or lack evidence.

## Persistence and replay

A checkpointer stores thread state; a store holds application-defined data beyond it.
Both need ownership and access decisions. An in-memory example is useful for local
execution but does not establish recovery after process loss.

Retries rerun node code and do not guarantee that an external effect happens once.
In the proposed design, persist or derive a stable operation identity before the effect;
inspect the destination's documented deduplication contract. Do not write state or retry
the destination during diagnosis. A lost response leaves the outcome uncertain.

Example design: an application would record a stable job identity before an effectful
node and send that identity to a destination that supports deduplication. A crash/resume
check belongs in an unexecuted operator verification plan, not this skill's actions.
Do not generate a fresh identity on every retry.

Interrupts use control flow that the runtime must observe. Avoid broad error handling
that swallows it. On resume, earlier code in the node can run again; keep ordering and
payload serialization compatible with the persistence mechanism.

## Evaluation focus

Inspect existing evidence of observable outcomes, not just the final text. Do not run model calls, graph invocations, state updates, or resume/retry experiments. Include changed contracts,
relevant failure paths, resume behavior and data isolation. Keep deterministic fixtures
separate from provider integration evidence. Record package versions and stop reasons.

## Primary sources

1. [LangChain: v1 migration guide](https://docs.langchain.com/oss/python/migrate/langchain-v1)
   — imports, agent construction, middleware and streaming changes.
2. [LangChain: agents](https://docs.langchain.com/oss/python/langchain/agents)
   — agent components and configuration; select APIs for the installed version.
3. [LangChain: tools](https://docs.langchain.com/oss/python/langchain/tools)
   — schemas, runtime context, state access and execution contracts.
4. [LangChain: structured output](https://docs.langchain.com/oss/python/langchain/structured-output)
   — strategies, validation and model/provider constraints.
5. [LangGraph: persistence](https://docs.langchain.com/oss/python/langgraph/persistence)
   — thread checkpointers and cross-thread stores.
6. [LangGraph: fault tolerance](https://docs.langchain.com/oss/python/langgraph/fault-tolerance)
   — retry boundaries, idempotency and version-specific timeout behavior.
7. [LangGraph: interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts)
   — resume, control exceptions, ordering and serializable payloads.
8. [Official LangChain skills](https://github.com/langchain-ai/langchain-skills)
   — public workflow inspiration; repository content can change independently.

## Attribution and limits

Consulted the official `langchain-fundamentals` skill in `langchain-ai/langchain-skills`.
Its repository [license](https://github.com/langchain-ai/langchain-skills/blob/main/LICENSE)
is MIT, copyright LangChain, Inc. No upstream skill text, scripts or installer are
bundled here. If substantial upstream material is copied later, preserve its license
and attribution. This skill is an independent synthesis, not an official distribution.

Do not import a public skill's global defaults or broad migration prescriptions without
checking the user's task, installed versions and framework responsibilities.
