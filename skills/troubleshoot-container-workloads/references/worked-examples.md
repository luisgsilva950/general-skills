# Worked investigations and optimization decisions

**Authorized scope:** Use existing evidence first, then complete the requested safe changes and relevant verification under the boundary in `SKILL.md`. These examples guide the work; they do not authorize actions, override explicit review-only limits, or permit deletion, secret exposure or service disruption.

Reviewed: 2026-11-30. These are synthetic cases, not measurements from a real deployment. Use them to practice interpreting evidence and designing a discriminating experiment. Adapt units, runtime semantics and operating constraints to the actual system.

## Contents

- [A Docker CPU percentage needs a denominator](#a-docker-cpu-percentage-needs-a-denominator)
- [Two memory charts can describe different accounting](#two-memory-charts-can-describe-different-accounting)
- [An HPA percentage can change without an application improvement](#an-hpa-percentage-can-change-without-an-application-improvement)
- [Low CPU can hide a connection wait](#low-cpu-can-hide-a-connection-wait)
- [A restart code is not a diagnosis](#a-restart-code-is-not-a-diagnosis)
- [Compare useful work and latency](#compare-useful-work-and-latency)

## A Docker CPU percentage needs a denominator

Assume Linux Docker CLI accounting, eight logical CPUs visible to the daemon, and an effective container CPU quota of two cores. The container reports approximately 185% CPU during the same interval in which p99 latency rises.

- The display corresponds to approximately 1.85 CPU cores used, not 185% of the host's entire capacity.
- Relative to the stated two-core quota, average use is approximately 92.5%.
- Relative to eight logical CPUs, it is approximately 23.1%, but that host-relative number does not describe the container's quota headroom.

None of those ratios proves the root cause. Inspect existing evidence of the workload's burst behavior, cgroup throttling counters, runnable work, request queueing and retained application profiles. An average can conceal short quota exhaustion.

If 78 out of 100 measured enforcement periods experienced throttling, the ratio is 78% of periods. Do not translate it into 78% CPU time lost. Use duration accounting carefully and correlate it with the request timeline.

If a CPU-heavy serialization path is measured, first consider reducing that work. If useful parallel work is constrained by a deliberately small quota and node capacity is available, a scoped quota experiment may be appropriate. Compare tail latency, throughput, total CPU demand and neighbor impact at the same load only within an authorized environment with bounded safe effects; otherwise specify the missing verification. Avoid removing every limit or changing all process counts at once.

Sources: [Docker stats](https://docs.docker.com/reference/cli/docker/container/stats/), [Docker CPU calculation](https://github.com/docker/cli/blob/master/cli/command/container/stats_helpers.go), [cgroup v2 CPU controller](https://docs.kernel.org/admin-guide/cgroup-v2.html).

## Two memory charts can describe different accounting

Assume a Linux cgroup v2 container with a 2,048 MiB limit. At one instant, raw charged usage is 1,536 MiB and `inactive_file` is 768 MiB. Under the documented CLI subtraction, the displayed usage would be approximately 768 MiB. A dashboard plotting raw usage and the CLI can therefore disagree without either measuring application heap.

The container still needs investigation if it approaches its effective memory boundary or users see failures. Inspect which memory is charged, what is reclaimable in practice, the workload phase and the actual enforcement events. Do not use the lower displayed number as proof of safety or subtract cache again from an already adjusted series.

If raw usage grows while the adjusted figure is relatively stable, cache behavior is one hypothesis. If heap retained after comparable workload cycles grows, application retention becomes more plausible. Native allocations, thread stacks, process multiplication, tmpfs and allocator behavior can also matter. Identify the missing runtime observation before proposing a leak diagnosis or memory change. Use an existing measurement if available; collect a bounded profile or verify a justified configuration correction only within the authorized safe scope.

Sources: [Docker stats memory note](https://docs.docker.com/reference/cli/docker/container/stats/), [cgroup v2 memory controller](https://docs.kernel.org/admin-guide/cgroup-v2.html).

## An HPA percentage can change without an application improvement

Assume one relevant container per Pod, valid metrics for the comparison and an HPA using CPU resource utilization. Each container consumes 400m CPU, requests 100m and has a 1,000m limit.

| Comparison | Arithmetic | Meaning |
| --- | --- | --- |
| Usage as cores | 400m / 1,000 | 0.4 cores |
| Usage relative to request | 400m / 100m | 400% request utilization |
| Usage relative to limit | 400m / 1,000m | 40% of the configured limit |

The HPA resource-utilization denominator is the request, not the limit. A dashboard displaying 40% and an HPA displaying 400% can be consistent. Additional containers, missing requests or metrics, unready Pods and other metric target types need their own analysis.

Changing the request to 400m would make the same measured usage appear as 100% of the request. That changes scheduling/scaling inputs; it does not prove that the application became four times more efficient. Review demand, placement, HPA policy and downstream capacity before recommending a new value.

Read controller conditions by their type, status, reason and message. A `ScalingLimited=False` condition alone does not mean the HPA has failed. Missing metrics are not zero demand. Follow the documented algorithm and observed conditions rather than treating every False value as a fault.

Source: [Kubernetes HPA](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/).

## Low CPU can hide a connection wait

Assume a Rails application uses four Puma worker processes, up to ten request threads per process, and a pool of five database connections per process for the relevant database role. These illustrative settings permit up to twenty connections for that web pool while up to forty request threads may be active. Other roles, job processes, replicas and rollout surge add their own budgets.

Suppose traces show slow requests spending most of their time waiting to check out a connection, while SQL execution itself is short and container CPU is low. Increasing replicas or request threads is not automatically an improvement. It may multiply database demand or deepen contention elsewhere.

Check connection lifetime, transactions held while doing network work, active request distribution, job concurrency and the database's actual capacity. A smaller concurrency bound, shorter connection ownership, a query fix or a justified pool adjustment are different experiments. Choose the experiment supported by the wait evidence and compare request latency and the database budget together when the bounded check is safe and authorized. State any unperformed runtime check.

The calculation is a capacity model, not a measurement of simultaneously open connections. Pools can allocate lazily, additional pools can exist, and deployment configuration can differ from a file's defaults.

Sources: [Puma](https://puma.io/puma/file.README.html), [Active Record connection pool](https://api.rubyonrails.org/classes/ActiveRecord/ConnectionAdapters/ConnectionPool.html), [Solid Queue](https://github.com/rails/solid_queue).

## A restart code is not a diagnosis

Assume a container exits with 137 during a rollout, then starts successfully with low memory usage. That is consistent with a forced kill, including a shutdown timeout; it is also compatible with OOM. The code and the post-restart sample do not distinguish them.

Align the last container's identity and termination time with deployment events, current/previous logs, recorded OOM state, cgroup events and authorized node evidence. For Kubernetes, distinguish readiness failures from liveness/startup actions and node-pressure eviction. For standalone Docker, an unhealthy status does not automatically imply Kubernetes-style liveness restart behavior.

If evidence shows a shutdown that never finishes before the grace period, inspect signal handling, in-flight requests, job ownership and graceful termination. Raising memory would not address that mechanism. If an OOM is established, continue to its memory/pressure mechanism instead of assuming all OOMs are application leaks.

Sources: [Docker exit signals](https://docs.docker.com/reference/cli/docker/container/ls/#filter-by-exit-signal), [Kubernetes Pod lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/), [Kubernetes probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/).

## Compare useful work and latency

Consider an illustrative steady-state baseline of 200 successful requests/second and 120 CPU seconds consumed over 60 seconds. That is 12,000 completed requests, two average cores and 0.010 CPU seconds per successful request.

A candidate consumes 72 CPU seconds over the same minute but completes only 80 requests/second. It uses 1.2 average cores, but 0.015 CPU seconds per successful request. It has lower CPU utilization and worse work-normalized CPU demand. Inspect rejected, queued and retried work before making any efficiency claim.

A result reporting an executed experiment or describing a remaining plan should include enough context to interpret the comparison:

| Record | Why it matters |
| --- | --- |
| Accepted/completed request rate, request mix and input size | The comparison must represent similar useful work |
| p50/p95/p99 or relevant job-age distribution | Averages can hide the failure users experience |
| Errors, retries and backlog change | Work can disappear from the success count or move into a queue |
| CPU seconds, memory peaks and process/replica configuration | Per-container percentages can hide total resource growth |
| Warm-up, cache state, test duration and dependency conditions | These can change the apparent result independently of the patch |
| Prediction, observed mechanism, outcome and rollback decision | The experiment should test a causal explanation, not merely produce charts |

Propose the smallest change supported by the actual service objective and available evidence. A throughput tradeoff may be intentional, but state it rather than calling every lower resource number an improvement.

Sources: [Brendan Gregg — USE method](https://www.brendangregg.com/usemethod.html), [Google SRE — Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/).
