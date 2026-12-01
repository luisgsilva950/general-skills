# React practices and sources

> **Read-only reference:** All implementation examples and operational procedures below are design material for proposals in the response. Inspect existing evidence only. Do not execute examples, change files or resources, run tests/profilers, invoke models or tools with effects, or apply migrations. Any runtime verification described here is an unexecuted operator plan.

Reviewed: 2026-11-30. Recheck the resolved version before applying current documentation.
This is original guidance; linked documentation remains authoritative for API details.

## Decisions and examples

| Situation | Useful decision | Pitfall |
| --- | --- | --- |
| A filtered list is copied into state by an effect | Calculate from current inputs; measure before caching | Redundant state synchronization |
| Search responses arrive out of order | Associate results with the active request | Assuming debounce guarantees order |
| A websocket reconnects repeatedly | Examine dependencies and cleanup ownership | Removing dependencies to hide the issue |
| A form is slow while typing | Localize state and measure separate costs | Memoizing everything |
| A framework-specific optimization is suggested | Verify runtime and supported boundaries | Applying Next.js APIs to a Vite SPA |
| A component fails after reload | Compare persisted state and reconstruction | Treating a streaming screenshot as persistence evidence |

Keep the output focused on mechanism, an unapplied proposal, and existing evidence.
When evidence is missing, describe an unexecuted reproduction that would distinguish hypotheses; do not start the app or trigger browser interactions.

## Primary references

1. [React: Components and Hooks must be pure](https://react.dev/reference/rules/components-and-hooks-must-be-pure)
   — Rendering purity, immutable inputs, and side-effect boundaries.
2. [React: You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
   — Derived values, event-driven actions, and redundant synchronization.
3. [React: Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects)
   — Dependencies, cleanup, request races, and development lifecycle checks.
4. [React: Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure)
   — State ownership, redundancy, contradictions, and update structure.
5. [React: memo](https://react.dev/reference/react/memo)
   — Optimization rather than a correctness contract; compiler considerations.
6. [React: Profiler](https://react.dev/reference/react/Profiler)
   — Rendering measurements and profiling-build limitations.
7. [React: input](https://react.dev/reference/react-dom/components/input)
   — Labels, controlled inputs, and interaction behavior.
8. [React: use client](https://react.dev/reference/rsc/use-client)
   — Server Component module boundaries in supporting environments.

## Public skill reviewed

[Vercel React Best Practices](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/SKILL.md)
and its [README](https://github.com/vercel-labs/agent-skills/blob/main/README.md) declare MIT licensing.
They informed the separation of network, bundle, server, and rendering work.
This skill does not copy their rule text/code or inherit Next.js-specific assumptions.
Before importing substantial material, retrieve its exact license and preserve required notices.
