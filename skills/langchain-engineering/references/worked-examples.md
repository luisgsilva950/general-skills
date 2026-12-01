# LangChain and LangGraph: match orchestration to the job

> **Read-only reference:** All implementation examples and operational procedures below are design material for proposals in the response. Inspect existing evidence only. Do not execute examples, change files or resources, run tests/profilers, invoke models or tools with effects, or apply migrations. Any runtime verification described here is an unexecuted operator plan.

Reviewed: 2026-11-30. Original decision examples. Pseudocode below describes application contracts, not executable package APIs. Inspect installed versions before choosing constructors, context types, stream modes or persistence adapters.

## Select the smallest mechanism

| Actual requirement | Mechanism to evaluate first | Evidence that justifies more |
| --- | --- | --- |
| Extract fields from one document | One model call with a supported output schema | A measured quality problem or a real tool dependency |
| Let a model choose among a few authorized operations | A compatible standard agent loop with bounded tool execution | Explicit state transitions or branching that the ordinary loop cannot express clearly |
| Resume a multi-step business process after interruption | An explicit workflow with suitable durable state | Required recovery points and externally observable effects |
| Run independent deterministic transformations | Ordinary application functions or jobs | No LLM orchestration is needed merely to call several functions |

Avoid installing LangGraph to make one extraction call feel architectural. Conversely, a handwritten growing loop with hidden state and recovery requirements may be harder to maintain than a supported graph. State the concrete capability that changes the choice.

## Design recovery around one business operation

Suppose a workflow produces an export and sends its location to a customer. A durable checkpoint can preserve workflow state, but an interrupted node may re-execute code. Treat external effects separately. This pseudocode is a non-executed design proposal: do not create exports, send notifications, or record outcomes under this skill:

```text
operation_id = the durable identity of this requested export
export = create_or_find_export(operation_id, authorized_parameters)
location = generate_or_find_completed_output(export)
send_notification(operation_id, permitted_recipient, location)
record_outcome(export, observed_result)
```

Each operation above needs its own stated contract; `create_or_find` is not magical deduplication. Enforce uniqueness where concurrent workers can create the same record. A stable operation ID must survive retries and resume; a fresh random ID inside the retried node changes the operation.

If notification delivery supports idempotency, use the destination's documented semantics. If it does not, a lost response can leave an unknown outcome; design reconciliation or acceptable duplicate behavior. Writing “sent” locally after the call does not close that failure window. Avoid an exactly-once claim based solely on checkpointing.

Keep interruption points and effectful work in an order that can safely replay. Verify the installed runtime's behavior when resuming a node; do not swallow its control exception with a broad error handler. Use actual durable storage if recovery after process loss is required.

## Separate memory identity from permission

A conversation/thread ID identifies persisted state. It does not prove that the requester owns that state. Resolve the actor in trusted runtime context, authorize the selected thread or store namespace, and keep cross-tenant access checks in application code. Do not trust a model-generated user ID or allow a client to select any namespace without authorization.

Define whether state is task-scoped, conversation-scoped or shared beyond a thread. Review whether the proposed design preserves only necessary information and honors retention requirements. Report any required deletion as an operator responsibility; do not delete or persist memory during the review. An in-memory saver is useful for local development but is not evidence of restart recovery.

## Evaluate the actual failure question

The following are verification designs for an operator, not actions to execute under this skill:

- For schema handling, propose valid, invalid and semantically unsupported outputs; distinguish a parse success from a supported answer.
- For tool authorization, describe mismatched-ownership fixtures at the application boundary without creating or submitting them.
- For replay, describe interruption after the external effect and before the local record/checkpoint, with observations of repeated work and recovery. Do not invoke, interrupt, or resume the graph.
- For model quality, propose representative held-out prompts and measures of task outcomes, tool choices, cost, latency and stop reasons. Do not call providers or evaluators.

Mocks can exercise application control flow. They cannot show that a live provider accepts the request or that a model chooses the correct operation. Inspect existing verification results and state which proposed checks remain unexecuted.

## Primary sources

- [Agents](https://docs.langchain.com/oss/python/langchain/agents)
- [Tools and runtime context](https://docs.langchain.com/oss/python/langchain/tools)
- [Persistence](https://docs.langchain.com/oss/python/langgraph/persistence)
- [Durable execution](https://docs.langchain.com/oss/python/langgraph/durable-execution)
- [Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts)
