# RubyLLM: inspect the full application path

> **Scope and safety:** Examples explain engineering decisions; they do not grant authority to execute them. Complete requested implementation and relevant verification within the user's current scope and actual permissions. Inspect effects before running commands, preserve existing work, and avoid deletion, data loss, secret exposure, or service disruption. Report observed results separately from checks that remain unexecuted.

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

A model's statement “I cannot access files” is a claim to investigate, not a capability inventory. Inspect a captured request/tool path for a scoped document. If needed for an authorized correction, use a controlled document and inspect tool/provider effects before a focused reproduction. State any actual permission or environment limit. Avoid exposing secrets or document content in diagnostic logs.

## Treat streaming and persisted history as related contracts

Consider a run containing a text introduction, a tool call and a final answer. A chunk handler that saves only visible text may produce an apparently correct live screen but an incomplete history after reload. A handler that assumes every chunk contains text can also fail on tool metadata or partial arguments.

Use the release's supported persistence integration where suitable. Inspect what records and intermediate states it creates. Ensure application validations and rendering accept the documented intermediate states, and use completion/termination evidence before marking a run finished. Do not loosen every validation merely to accommodate an unknown stream shape.

Verify event sequences and reload rendering from scoped persisted records using controlled replies for deterministic application checks. Distinguish a completed run, a failed tool, a canceled run and a stream disconnected from a still-running background task. Cancellation does not undo a tool's external effect. Resuming or retrying must follow the installed release's semantics and the application's operation identity.

## Keep tools narrow and authorized

For an invoice-reading tool, let the model supply a constrained invoice identifier; obtain the authenticated actor from trusted application context. Look up the invoice through the permitted scope and return only fields needed by the task. State the meaning of “not found,” “not authorized,” “query failed” and “partial results” according to the application's disclosure policy.

An empty array should not simultaneously mean no matches and a failed database connection. Model-readable descriptions help interpretation, but code enforces permission and domain validity. An existing Rails model or query may own the operation; do not add a generic tool service hierarchy unless it has a concrete responsibility.

When reviewing a proposed write-capable application feature, describe the effect, authorization, durable operation identity, repetition semantics and outcome reconciliation. Keep a review-only request within that scope. When the user authorizes implementation, complete the local correction and safe verification without redundant approval; a product approval mechanism alone does not authorize live external effects.

## Verify at the layer that can answer the question

| Question | Suitable evidence |
| --- | --- |
| Does the tool deny another account's invoice? | Application-level authorization test with distinct identities |
| Does history render after reload? | Persisted records and a fresh render, including tool-only/intermediate states |
| Does this provider accept this schema and modality? | A scoped integration call using the installed configuration |
| Does the assistant choose the right tool? | Representative model evaluation with observable tool trajectories |
| Can a repeated write duplicate an effect? | Repeated delivery and failure-window tests at the effect boundary |

Choose checks from the evidence table that address the requested work. Inspect tool and persistence effects before running them within the authorized environment, report actual results, and label missing checks unexecuted. Do not claim live-model quality from deterministic model stubs or infer that stubs make every tool effect safe.

## Primary sources

- [AI Coding Assistants](https://rubyllm.com/ai-coding-assistants/)
- [Tools](https://rubyllm.com/tools/)
- [Streaming](https://rubyllm.com/streaming/)
- [Rails integration](https://rubyllm.com/rails/)
- [Testing](https://rubyllm.com/testing/)
