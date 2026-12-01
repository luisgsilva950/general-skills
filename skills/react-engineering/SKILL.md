---
name: react-engineering
description: Implement, diagnose, and review React components, hooks, state, effects, data fetching, rendering boundaries, and measured UI performance. Use for React behavior changes, async interaction bugs, component architecture, or React performance work. Exclude backend-only tasks, generic JavaScript questions, cosmetic edits with no React behavior, and React Native platform work unless its APIs are verified separately.
---

# React Engineering

Build correct interactions first and use measurements to choose optimizations.
Respond in the user's language and preserve the project's conventions.
Use this procedure selectively; a small fix does not require an application audit.

## Establish the environment

1. Read applicable project instructions and the files relevant to the task.
2. Identify the resolved React version from the lockfile, not only the package range.
3. Identify the framework, bundler, routing, fetching, styling, and testing setup.
4. Determine whether rendering is client-only, SSR, React Server Components, or mixed.
5. Check whether React Compiler or another build-time optimizer is actually enabled.
6. Read version-matched primary documentation before using an unfamiliar API.
7. Preserve the installed stack unless the requested outcome requires changing it.

Consult [practices](references/practices.md) for examples and primary sources.
Treat public React/Next.js checklists as conditional advice, not local architecture facts.

## Define the observable result

- Identify the user interaction and the behavior that must change.
- Include loading, success, empty, error, and disabled states when present.
- Identify relevant persistence, navigation, reload, and hydration behavior.
- State the smallest acceptance check that demonstrates success.
- Separate a correctness bug from perceived latency or measured rendering cost.

## Model state and ownership

1. Identify the source of truth for each piece of information.
2. Keep transient state near its owner unless multiple consumers require sharing.
3. Derive values from current props/state when storage would create synchronization work.
4. Replace contradictory flags with explicit states when this clarifies transitions.
5. Avoid duplicating a selected object when its identity can reference authoritative data.
6. Preserve controlled/uncontrolled input contracts throughout a component's lifetime.
7. Keep rendering pure and avoid mutating props, state, or non-local values.

Do not introduce a global state library to repair a local ownership problem.
Use a reducer or state machine when transitions justify it, not for every boolean.

## Classify effects and asynchronous work

- Put calculations in rendering and user-triggered actions in their event handlers.
- Use Effects for synchronization with external systems, not default data transformation.
- Include required reactive dependencies; fix stale closures instead of hiding warnings.
- Pair subscriptions, connections, timers, and event listeners with appropriate cleanup.
- Cancel requests when supported or ignore results that no longer belong to the active request.
- Verify that an older response cannot overwrite a newer interaction's state.
- Preserve correctness under mount, unmount, and development remount behavior.
- Do not remove Strict Mode or add a one-time ref to hide a broken lifecycle.
- Prefer the project's fetching/cache mechanism when it supplies the needed behavior.
- Inspect independent requests and waterfalls before changing rendering optimization.

Do not claim aborting a browser request undoes a server-side operation.
Use operation identity and server guarantees when an action must not be applied twice.

## Check rendering boundaries

1. Apply server/client guidance only when the actual framework supports that boundary.
2. Check transitive imports, environment-specific APIs, and serialized props.
3. Keep request-specific server data out of shared mutable module state.
4. Check initial HTML and client state agreement when hydration is relevant.
5. Investigate mismatches rather than suppressing warnings to conceal different behavior.
6. Do not add Next.js APIs or directives to a client-only app by analogy.

## Optimize from evidence

1. Define the interaction, device/workload, and metric before measuring.
2. Separate network latency, bundle loading, JavaScript work, layout, and rendering.
3. Use existing profilers and browser tooling; record environment and limitations.
4. Reduce unnecessary work or incorrect state flow before adding caching layers.
5. Add memoization when expensive repeated work and stable inputs make it useful.
6. Account for the enabled compiler and the maintenance cost of manual memoization.
7. Change one relevant factor and compare the same interaction before and after.

Do not use memoization as a correctness guarantee.
Do not report development double-renders as proof of a production regression.
Do not turn a small performance request into a framework/library migration.

## Verify the user flow

- Run relevant existing checks and add targeted coverage for a concrete regression risk.
- Exercise user-visible behavior rather than incidental component internals.
- Test reordered responses or rapid interaction when asynchronous state is involved.
- Check semantic controls, accessible labels, focus behavior, and keyboard operation.
- Check narrow layouts and long content when layout or inputs change.
- Verify persistence or SSR/hydration only when relevant to the changed flow.
- Inspect the running interface when available; state static-only validation limits.
- Record only checks executed and distinguish fixtures from integrated execution.

## Output and completion

Return a concise explanation containing:

1. The behavior changed or mechanism diagnosed.
2. The relevant state/effect/rendering decision and its evidence.
3. The implementation or concrete recommendation.
4. Verification results and unresolved limits.

Finish when the requested behavior is implemented or explained, relevant checks support it,
and remaining uncertainty is explicit. Avoid unrelated refactoring.

Read [worked examples](references/worked-examples.md) when choosing a concrete implementation or investigating the illustrated failure modes.
