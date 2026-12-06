# Worked investigations

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed 2026-11-30. All timings and artifacts below are synthetic examples. They demonstrate a method; they are not measurements from the user's systems.

## Contents

- [Separate the observation from the explanation](#separate-the-observation-from-the-explanation)
- [Investigate time before tuning SQL](#investigate-time-before-tuning-sql)
- [Investigate an agent's unsupported-operation claim](#investigate-an-agents-unsupported-operation-claim)
- [Treat a rollback as evidence with limits](#treat-a-rollback-as-evidence-with-limits)
- [Keep the fix proportional](#keep-the-fix-proportional)
- [Write a useful result](#write-a-useful-result)

## Separate the observation from the explanation

Compare these statements:

| Statement | Category | Next useful question |
| --- | --- | --- |
| Requests took about 1.8 seconds during a specific interval | Observation if supported by traces | Which spans account for the elapsed time? |
| The database is slow | Hypothesis | Is time spent executing SQL, acquiring a connection, or waiting on locks? |
| Latency rose after a release | Temporal association | What code, configuration, traffic or dependency behavior changed? |
| A larger connection pool made the test faster | Experimental observation | Did it remove waiting without shifting saturation to the database? |
| Therefore the index was wrong | Unsupported conclusion without further evidence | What observation connects index choice to the measured delay? |

State the smallest known scope: one endpoint, tenant, payload, browser, worker class or model configuration. Broad symptoms sometimes share a cause; they sometimes only share a dashboard.

The [Google SRE troubleshooting chapter](https://sre.google/sre-book/effective-troubleshooting/) supports using a model of the system and tests that discriminate explanations. The following examples are original applications of that approach.

## Investigate time before tuning SQL

Suppose a trace gives this synthetic breakdown:

| Span | Duration |
| --- | ---: |
| Connection acquisition | 1,450 ms |
| SQL execution | 35 ms |
| Application work and rendering | 115 ms |
| Other measured work | 200 ms |

An index may still matter elsewhere, but it cannot directly account for most of this particular request's elapsed time. Investigate the pool wait first.

| Hypothesis | Supporting observation to seek | Observation that weakens it | Discriminating next step |
| --- | --- | --- | --- |
| Worker concurrency exceeds available connections | Busy pool and pending requests during the same interval | Connections remain idle while requests wait | Compare pool occupancy with active web/job concurrency |
| A connection is held across a remote call | Long checkout duration overlaps remote I/O | Connections return promptly before that I/O | Trace the checkout-to-checkin interval around that path |
| Database locks keep existing borrowers occupied | Active sessions waiting on relevant locks | Sessions complete rapidly without lock waits | Inspect the relevant sessions and blockers within authorization |
| One unusually expensive query occupies connections | SQL duration and pool wait rise together | Query durations remain short and stable | Compare representative execution evidence for that query |

Choose the narrowest relevant inspection; do not collect every log or sensitive payload. Correlate timestamps and units, and account for sampling. Do not compare a warm-cache local run with a cold production interval as if the environments were equivalent.

If evidence shows a connection held unnecessarily during a slow HTTP request, move the remote operation outside that checkout or transaction boundary when authorized and the invariant allows it. Check reduced wait and unchanged correctness with a bounded representative test; for review-only work, describe that correction and check. Increasing pool size without understanding database capacity may shift rather than solve the bottleneck.

If an incident needs immediate mitigation, reducing competing background concurrency may be justified before a complete diagnosis. Label it as mitigation and retain relevant evidence. Perform a runtime change only within the authorized environment after resolving service-disruption risk; a local fix request does not authorize it.

## Investigate an agent's unsupported-operation claim

An assistant says, "This integration cannot upload files." That sentence does not establish the origin of the limitation.

Inspect the actual chain:

1. Did the installed provider/library version support the operation?
2. Did the application integration expose it?
3. Was the relevant tool available in this session?
4. Did the agent discover or invoke the right tool and argument schema?
5. Did permissions, a file-preparation requirement or a service response block execution?
6. Did the final answer accurately describe the result?

Possible evidence includes the tool inventory exposed to the session, the invocation and returned error, a version-matched integration implementation and the file reference supplied. A library's current website proving the capability exists is insufficient to show that an older installed integration exposed it.

Likewise, failure to find the exact sentence in source code does not prove the model invented the limitation. The conclusion may have arisen from a tool result, a stale capability description, a missing session tool or an inference. Bound the historical claim to artifacts actually available.

If the tool is present and its schema reveals a preparation step, identify that step and its effects. Complete the preparation and operation when the user's request already authorizes them and permissions allow it; otherwise state the specific missing requirement. Do not solve a tool-discovery issue by installing an agent orchestration framework.

## Treat a rollback as evidence with limits

Suppose a release is followed by errors, and rolling back restores service. This supports a relationship to something that changed with the release. It may not distinguish application code from configuration, dependency resolution, a data migration or changed workload routing.

Build a small timeline with known timestamps:

- Deployment and configuration changes.
- First observed failures and their affected inputs.
- Dependency incidents, traffic changes or scheduled work.
- Mitigation and recovery.

Choose the changed boundary most consistent with the error. Review reproduction evidence on comparable versions and run a safe reproduction when within the requested scope. If production-only state is essential or evidence is unavailable, state that limit rather than declaring the most plausible theory proven.

Use controlled fixtures and effects for an authorized reproduction. Inspect setup and cleanup first, preserve existing data, and avoid replaying live side effects. An isolated environment alone does not establish that an operation is safe.

## Keep the fix proportional

A race in a React request effect might require cleanup and relevance checks, not memoization or migration to another frontend framework. A missing database uniqueness guarantee might require a constraint and defined conflict behavior, not an event-driven architecture. A parser bug might need an explicit input case, not a general validation DSL.

For each proposed abstraction, state the present behavior it clarifies or protects. If the purpose remains vague, keep the direct implementation and record the concrete uncertainty. Temporary duplication can make two different rules easier to investigate than a helper with several unrelated flags.

Select a check that would have failed for the original problem. For a timing issue, include the ordering that creates it. For a performance issue, compare representative workloads and disclose changed conditions. A successful build alone does not establish either property.

Stop after the requested correction and meaningful supporting checks are complete, or the review-only result is concrete. Additional speculative cleanup can obscure the cause and increase the review surface.

## Write a useful result

Use a concise result structure:

```text
Conclusion: the measured delay is predominantly connection acquisition.
Mechanism: a request path retains the connection during a remote wait.
Evidence: trace X and the matching checkout interval; synthetic example here.
Proposed change: release the connection before remote work where invariants permit.
Verification: cite checks actually run and their results; identify any unexecuted checks.
Limit: historical production behavior outside available traces remains unknown.
```

Replace placeholders with real evidence in an actual investigation. Never present this example as an executed check. If the cause remains unresolved, provide the two strongest remaining explanations and the specific observation that would distinguish them.

For retries and timeout hypotheses, consult [AWS timeout/retry guidance](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/). For agent behavior, compare observable task outcomes rather than eloquence alone; see [Anthropic's evaluation discussion](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).
