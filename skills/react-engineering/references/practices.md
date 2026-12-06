# React practices and sources

> **Scope and safety:** Examples explain engineering decisions; they do not grant authority to execute them. Complete requested implementation and relevant verification within the user's current scope and actual permissions. Inspect effects before running commands, preserve existing work, and avoid deletion, data loss, secret exposure, or service disruption. Report observed results separately from checks that remain unexecuted.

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

Keep the output focused on the mechanism, requested change or review, and evidence.
When evidence is missing, use a safe local reproduction that distinguishes hypotheses if the task and permissions allow it; state any concrete execution limit.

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
