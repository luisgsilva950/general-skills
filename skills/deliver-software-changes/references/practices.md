# Checking and resuming a delivery

## A clean review, a wrong result

A dispatcher must see only open trips assigned to the selected driver. The implementation filters by driver. Its tests use one driver and only open trips. A code review might find the query readable and the tests green. Neither observation distinguishes the requested behavior from the current implementation.

An independent acceptance task could read:

> In the supplied local build, verify that the driver view lists only open trips for the selected driver. Use the isolated trip fixture. Report the inputs, expected and observed trip IDs, how you observed them and any limits. Do not edit the application or contact live services.

The verifier can choose a fixture with an open and a closed trip for one driver and an open trip for another. Compare exact IDs, not just a count. If the closed trip appears, the outcome is **unmet**. Route that counterexample back for correction. If the view cannot start, the UI result is **unverified**, even if the query returns the right IDs. A separate test of the query can still be useful evidence.

## Handoff without a second tracker

Use a short response for a single session. When the user requests a durable record, update the existing project issue, change note or other authorized destination rather than maintaining parallel versions. Saving a local note does not authorize posting it to an issue tracker. Preserve earlier evidence with its scope.

Example for an interrupted change; candidate names and observations are fictional:

```text
Goal: driver view shows only that driver's open trips. Local changes only.
Candidate: working copy B, including the filter edit after commit A.
Decision: the dispatch history must continue to include closed trips.
Met: fixture query at B returned only trip 17; closed 18 and other driver's 19 absent.
Unverified: driver view at B. Browser report was for A, before the filter edit.
Review: the reviewer saw A only. No approval or publication claimed.
Next: run the driver and history views against B; the fixture server was unavailable.
```

On resume, check for changes since B. A commit alone does not identify uncommitted edits. If a newer request includes paused trips, add an example that distinguishes them and revisit the affected expectations. An unchanged, unrelated check does not need to be rerun just because a session ended.

## A single-session change

For a small change, an adequate handoff could be: “In the local build, driver Lee's view now shows open trip 17 only. Reopening history still shows 17 and 18. Both checks used the isolated browser fixture; no live dispatch was attempted.” Use that brevity only when those observations are real and no required check is outstanding.

## Sources

Reviewed 2026-12-26.

- [Anthropic: Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) describes incremental work, progress artifacts and recovering context across sessions. No particular agent framework, file layout or commit policy is required here.
- [Anthropic: Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) distinguishes task, trajectory, grading and the final state of the environment. The review and acceptance split and the three evidence labels are local recommendations.
