# MCP contract examples

## A bounded search

A librarian wants the available edition of a title. Two records share the same name. A useful search accepts a title and a bounded page size, returns edition IDs, display titles and availability, and exposes a continuation when present. An optional detail tool accepts the stable edition ID. Neither response needs the borrower's identity.

Test with the available edition on page two. A client must follow the returned continuation without interpreting it. Verify that the next call preserves the query and caller scope. Exercise empty results and an out-of-scope ID using synthetic records. A successful tool listing alone cannot reveal a missing field or an unusable cursor.

## A write with an unknown outcome

An upstream booking operation times out after accepting the request. Return an indeterminate outcome and a safe lookup path when one exists. Reuse an idempotency key only under the provider's documented contract. Without a reliable way to reconcile, report the uncertainty and stop automatic retries. A mock that records accepted bookings can reveal duplicate effects without placing a real booking.

## Version-specific checks

For peers using MCP 2025-11-25, check the following against the matching SDK.

- [Lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) covers initialization, version agreement and capability negotiation. Use an SDK session to exercise discovery and calls together.
- [Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) defines tool schemas and results. An unknown tool is a protocol error. A business rule failure such as a full event belongs in a tool result with `isError: true`. Keep the SDK's protocol handling intact.
- [Transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) reserves stdio stdout for protocol messages. Use stderr for redacted diagnostics. Streamable HTTP requires Origin validation and rejection of an invalid supplied origin. Bind local servers to loopback.
- [Security guidance](https://modelcontextprotocol.io/specification/2025-11-25/basic/security_best_practices) explains the token passthrough risk. Validate credentials intended for this server and use separately authorized downstream access.

Reviewed 2026-12-19. [Anthropic mcp-builder](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/mcp-builder) (Apache-2.0) informed the client task, schema and evaluation workflow. The small tool surface and isolated examples are collection choices. Verify the target revision before adopting any protocol detail.
