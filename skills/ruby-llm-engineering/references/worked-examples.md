# RubyLLM: inspect the full application path

> **Read-only reference:** All implementation examples and operational procedures below are design material for proposals in the response. Inspect existing evidence only. Do not execute examples, change files or resources, run tests/profilers, invoke models or tools with effects, or apply migrations. Any runtime verification described here is an unexecuted operator plan.

Reviewed: 2026-11-30. Original scenarios. Resolve exact method names and configuration against the installed gem and its packaged coding-assistant guidance. These examples describe contracts rather than assume one release's API.

## Separate a model capability from an enabled application feature

When a user asks why an assistant cannot inspect a document, investigate the path:

| Boundary | Evidence to inspect | Possible distinct failure |
| --- | --- | --- |
| Model/provider | Configured model, supported modality and request shape | The selected combination does not support that input |
| Integration | Actual attachment encoding, accessible file lifetime and provider parameters | Application never sends the document correctly |
| Tool exposure | Tools supplied to this run and their schemas | A document-reading tool exists but was not enabled |
| Authorization | Actor, document ownership and service access | The operation is properly denied or incorrectly scoped |
| Execution | Tool events, errors, timeout and complete response | A requested read failed or returned only part of the content |
| Presentation | Stream events and persisted transcript | The UI displays a partial or misleading result |

A model's statement “I cannot access files” is a claim to investigate, not a capability inventory. Inspect an already captured request/tool path for a scoped document. If none exists, describe the missing reproduction as an unexecuted operator plan; do not upload a document, invoke a model, or start tool execution. Avoid exposing secrets or document content in diagnostic logs.

## Treat streaming and persisted history as related contracts

Consider a run containing a text introduction, a tool call and a final answer. A chunk handler that saves only visible text may produce an apparently correct live screen but an incomplete history after reload. A handler that assumes every chunk contains text can also fail on tool metadata or partial arguments.

Use the release's supported persistence integration where suitable. Inspect what records and intermediate states it creates. Ensure application validations and rendering accept the documented intermediate states, and use completion/termination evidence before marking a run finished. Do not loosen every validation merely to accommodate an unknown stream shape.

Inspect retained event sequences and existing reload-rendering results from persisted records. Do not start a new stream or trigger a render through an application path. Distinguish a completed run, a failed tool, a canceled run and a stream disconnected from a still-running background task. Cancellation does not undo a tool's external effect. Resuming or retrying must follow the installed release's semantics and the application's operation identity.

## Keep tools narrow and authorized

For an invoice-reading tool, let the model supply a constrained invoice identifier; obtain the authenticated actor from trusted application context. Look up the invoice through the permitted scope and return only fields needed by the task. State the meaning of “not found,” “not authorized,” “query failed” and “partial results” according to the application's disclosure policy.

An empty array should not simultaneously mean no matches and a failed database connection. Model-readable descriptions help interpretation, but code enforces permission and domain validity. An existing Rails model or query may own the operation; do not add a generic tool service hierarchy unless it has a concrete responsibility.

When reviewing a proposed write-capable application feature, describe the effect, authorization, durable operation identity, repetition semantics and outcome reconciliation. The review itself remains read-only: do not invoke the operation, persist state, or turn a product approval mechanism into permission for this skill to write.

## Propose verification at the layer that can answer the question

| Question | Suitable evidence |
| --- | --- |
| Does the tool deny another account's invoice? | Application-level authorization test with distinct identities |
| Does history render after reload? | Persisted records and a fresh render, including tool-only/intermediate states |
| Does this provider accept this schema and modality? | A scoped integration call using the installed configuration |
| Does the assistant choose the right tool? | Representative model evaluation with observable tool trajectories |
| Can a repeated write duplicate an effect? | Repeated delivery and failure-window tests at the effect boundary |

The evidence table describes checks an operator could perform; it does not authorize executing them here. Inspect existing results if supplied and label missing checks unexecuted. Do not claim live-model quality from deterministic model stubs, or treat stubs as permission to invoke tool effects or persistence.

## Primary sources

- [AI Coding Assistants](https://rubyllm.com/ai-coding-assistants/)
- [Tools](https://rubyllm.com/tools/)
- [Streaming](https://rubyllm.com/streaming/)
- [Rails integration](https://rubyllm.com/rails/)
- [Testing](https://rubyllm.com/testing/)
