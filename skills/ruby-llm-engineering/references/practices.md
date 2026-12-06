# RubyLLM practices and source map

> **Scope and safety:** Examples explain engineering decisions; they do not grant authority to execute them. Complete requested implementation and relevant verification within the user's current scope and actual permissions. Inspect effects before running commands, preserve existing work, and avoid deletion, data loss, secret exposure, or service disruption. Report observed results separately from checks that remain unexecuted.

Reviewed: 2026-11-30. Original synthesis. The stable site identified itself as 2.2.3 during research; this is a dated observation, not a required version. Inspect the application's installed gem and use matching documentation before selecting any API.

## Version and provenance

RubyLLM provides its own coding-assistant skill and recommends using the copy packaged with the application's gem when possible. This aligns guidance with dependencies. Repository `main`, `/next/`, stable documentation, and legacy documentation may describe different contracts.

Source: [AI Coding Assistants](https://rubyllm.com/ai-coding-assistants/).

## Tool boundaries

The model supplies arguments; the tool implementation must apply the authenticated user's scope and validate the operation. Tool descriptions should explain what an operation returns and what it cannot conclude. Preserve a distinction between empty data, partial coverage, and a failed query when consumers depend on it.

Source: [Tools](https://rubyllm.com/tools/).

## Streaming as a protocol

Chunks can contain metadata or partial tool-call arguments without text. Use the final response for complete result/usage information where the installed release supports it. Inspect termination information before presenting a partial stream as finished. Track identities when several model responses are part of one tool loop.

Cancellation is cooperative at documented boundaries and does not automatically undo external effects. Confirm the exact behavior for the running release and tool type.

Source: [Streaming](https://rubyllm.com/streaming/).

## Persistence and request context

Inspect which records RubyLLM creates and when, including streaming placeholders and tool-only responses. Verify application validations against those intermediate states. Inspect saved records and verify reload rendering using controlled conversations and scoped persistence when implementation is requested; do not assume streamed text is the stored transcript.

Use supported context/configuration APIs for per-request credentials. Review connection lifecycle when moving model work into background execution.

Sources:

- [Rails Integration](https://rubyllm.com/rails/).
- [Advanced Rails Configuration](https://rubyllm.com/rails-advanced-config/).

## Large results and loaded instructions

File-store previews and paths are a context-management mechanism. The application must make the remaining content accessible and preserve its lifetime as required. A preview is not a complete dataset. Check actual offloading thresholds and read tools in the installed version instead of embedding constants from a current guide.

A skill supplies instructions and resources. Its presence does not imply that it was loaded, and loading it does not mean the runtime can execute every referenced script. Check discovery, activation, and execution separately.

Sources:

- [File Stores](https://rubyllm.com/file-stores/).
- [Skills](https://rubyllm.com/skills/).

## Verification layers

Controlled model replies can exercise application tools, persistence, rendering, and error handling without a live model. They do not show whether a real model chooses the correct tool or whether a provider accepts a request. Keep these claims separate and identify any missing evaluation or integration check. Controlled replies can invoke effectful tools or persist messages, so inspect and isolate the complete path before running relevant authorized tests.

Source: [Testing](https://rubyllm.com/testing/).

## Public skill inspiration and compatibility caution

Reviewed [the official RubyLLM coding skill](https://github.com/crmne/ruby_llm/blob/main/skills/rubyllm/SKILL.md). [License](https://github.com/crmne/ruby_llm/blob/main/LICENSE): MIT, copyright 2025 Carmine Paolino.

Useful lessons: identify the installed version, route to a focused guide, reuse framework APIs, and validate the application's own behavior. This original skill does not copy the upstream API sheet, require a generated Hotwire frontend, run upgrades, or assume all 2.x releases share behavior.

Some retrieved materials described interrupted tool calls differently. Treat retry/resume semantics as version-dependent: verify the installed implementation and relevant release documentation before recommending replay, recovery, or manual state repair.
