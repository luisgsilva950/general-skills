---
name: ruby-llm-engineering
description: Build, diagnose, or review RubyLLM application integrations involving model/provider configuration, tools, agents, structured output, streaming, Rails persistence, context, files, skills, or evaluation. Use for concrete ruby_llm code and behavior. Do not activate for generic LLM advice, LangChain code, plain Ruby questions, or an assumption that a capability exists in every RubyLLM version.
---

# RubyLLM Engineering

Ground changes in the application's installed RubyLLM API and verify the boundaries implemented by the application. Respond in the user's language. Preserve the existing frontend, provider choices, and architecture unless the task requires changing them.

## Resolve versions and capabilities

1. Read repository guidance, `Gemfile.lock`, Ruby/Rails versions, initializer, agent/tool declarations, and relevant tests.
2. Determine the installed `ruby_llm` version and related integration gems. Consult installed source or gem metadata when necessary.
3. Match documentation to that version. Distinguish released documentation, `/next/`, and legacy guides; never infer an upgrade requirement merely because the latest guide uses another API.
4. Prefer the official coding skill bundled with the installed gem as an API reference when available. Treat its recommendations as contextual guidance, not authorization to scaffold, migrate, or replace an application.
5. Identify the configured provider, model, capabilities, and execution path actually used. Support in a framework is not proof that a provider/model or this deployment enables it.

Read [practices and sources](references/practices.md) only for relevant topics. If online documentation and installed behavior differ, investigate the installed version and identify the discrepancy.

## Trace one turn

1. State the user-visible contract and the failure being investigated or behavior being added.
2. Trace request input, instructions, conversation state, available tools, model call, tool execution, result, and persistence.
3. Separate model choices from deterministic behavior in RubyLLM, the provider, and application code.
4. Identify authorization, side effects, timeout/retry boundaries, and the actual completion condition.
5. Select the smallest supported integration change; use existing APIs before implementing parallel persistence or orchestration.
6. Verify local application behavior using controlled model replies or the installed version's test facilities.
7. Use live-provider or model evaluations only when needed to answer a remaining integration or quality question, and label their scope accurately.
8. Report observed behavior, relevant versions, verification evidence, and unresolved dependencies.

## Tools and structured data

- Write descriptions around the operation, required inputs, result meaning, and important limits.
- Verify the parameter declaration API and generated schema for the installed release.
- Validate arguments and authorize access inside application code using authenticated context; never treat an identifier selected by the model as authorization.
- Return explicit empty, partial, and error outcomes when the application contract needs that distinction.
- Keep schema-valid output separate from semantically correct data; validate business constraints and provenance.
- Make mutating operations retry-safe. Check replay/resume behavior in the installed version before deciding when an effect can run again.
- Distinguish recovery-worthy tool errors from programming failures; preserve diagnostic evidence without leaking credentials or unrelated user data.

## Streaming and persistence

- Treat streamed chunks as partial events. Text may be absent, tool arguments may be incomplete, and usage may arrive only at completion.
- Use completed-call hooks or final objects when a consumer requires complete arguments or totals; verify their signatures first.
- Preserve message/response identity and order when transporting events across channels.
- Model completed, interrupted, cancelled, and failed responses explicitly. Receiving some text is not proof of successful completion.
- Inspect the final response and finish information supported by the installed provider/version.
- Verify the UI during streaming and after reconstructing the conversation from saved state.
- In Rails persistence, verify whether placeholder or tool-only assistant messages require empty content; avoid blanket validations that reject supported intermediate states.
- Reuse framework persistence and attach the application's rendering to its actual data contract instead of maintaining a second transcript unnecessarily.
- Verify cancellation semantics. A cancellation request need not interrupt an already-running Ruby tool or undo its effects.

## Context, files, and skills

- Identify which instructions, history, skills, and tools the model actually receives on the relevant turn.
- Inspect truncation, pagination, file-store offloading, and read/search capabilities before concluding that information is unavailable.
- Treat file paths and previews as references to evidence, not as proof the model read all of it.
- Confirm file-store lifetime, access scope, retention, and cross-job availability when results must survive beyond one request.
- Confirm skills support and loading behavior in the installed version; loading instructions does not grant permissions or provide missing execution capabilities.
- Keep code execution, data access, and side effects constrained by the host application's real controls.
- Do not hard-code current token budgets, model prices, or long-result thresholds into application logic without a versioned requirement.

## Integration boundaries

- Keep request-specific credentials and context isolated; do not mutate shared global configuration per user.
- Check the installed APIs for per-context configuration and background execution before adding thread-local workarounds.
- Avoid holding database transactions or checked-out connections through long network waits without a demonstrated requirement.
- Account for provider errors, partial streams, application retries, and tool retries as distinct failure paths.
- Reuse existing observability for model calls, tools, latency, usage, and termination; add fields only to answer a diagnostic question.
- Attribute a model's verbal explanation as a hypothesis until prompts, tool results, code, or traces support it.

## Verification and output

Test application-specific tools and orchestration, including authorization, result semantics, persistence/reload, and the requested interaction. Use the installed library's testing facilities when available; otherwise use the repository's established provider boundary.

A scripted reply verifies deterministic integration paths, not model reasoning, prompt quality, or provider request compatibility. State exactly which layer was exercised. Avoid a broad reimplementation of the library's own conformance suite.

Return:

- **Result:** user-visible behavior or supported diagnosis.
- **Version/capability basis:** installed release and provider/model assumptions that matter.
- **Mechanism and evidence:** application/library/provider responsibilities.
- **Verification:** actual tests or observations and their coverage.
- **Open items:** only concrete gaps that affect confidence or release readiness.

Finish when the requested integration works under its relevant checks, or the investigation is supported with clear remaining hypotheses. Evaluation cases are in [evals/cases.json](evals/cases.json).

Read [worked examples](references/worked-examples.md) for concrete boundary decisions and focused verification scenarios.
