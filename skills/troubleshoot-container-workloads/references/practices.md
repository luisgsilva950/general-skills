# Measurement principles and primary sources

**Authorized scope:** Use existing evidence first, then complete the requested safe changes and relevant verification under the boundary in `SKILL.md`. These examples guide the work; they do not authorize actions, override explicit review-only limits, or permit deletion, secret exposure or service disruption.

Reviewed: 2026-11-30. This is original synthesis. Documentation linked through `current`, `latest` or a default branch is an entry point; select the version matching the actual workload before applying commands, fields or guarantees.

## Start with the question

Describe what users or job consumers experienced, then identify the resource or dependency that could explain it. Brendan Gregg's USE method provides a resource-oriented lens: distinguish busy capacity, queued demand and errors. Google's SRE monitoring guidance connects infrastructure observations with latency, traffic, errors and saturation. Neither method makes high utilization an automatic fault or low averages proof of spare capacity.

Use existing telemetry first. Docker stats, Kubernetes status, recent events and application logs may answer a narrow question. Historical analysis needs retained measurements; Metrics Server is not a general time-series database. Adding Prometheus, a hosted APM product or a new collector is a separate operational choice, not a prerequisite to analyze a supplied snapshot.

## Define the measurement contract

Record the entity, producer, unit, measurement window and aggregation for each decisive observation. A container, pod, process, node and application endpoint have different identities. A recreated pod or restarted container can reset counters and change the entity behind a familiar name.

| Calculation | Meaning | Conditions and limits |
| --- | --- | --- |
| CPU seconds delta / wall-clock seconds | Average cores consumed | Apply counter reset handling and attribute to the intended container |
| Used cores / effective CPU quota in cores | Average use relative to that quota | Only when a finite applicable quota exists; account for hierarchy and placement constraints |
| Used cores / configured CPU request | Request-relative utilization | This denominator is relevant to utilization-based resource HPA, not a CPU cap |
| Network or block bytes delta / elapsed seconds | Average transfer rate | Counters may reset; bytes alone do not establish latency or saturation |
| CPU seconds / successful completed work | Work-normalized CPU demand | Compare the same useful work and include the cost of failures/retries |
| Throttled periods / enforcement periods | Fraction of periods experiencing throttling | Not the fraction of CPU time lost and not necessarily the whole latency cause |

Use resource measurements and application outcomes together. Do not average per-pod p95 or p99 values into a fleet percentile. If histogram buckets with compatible boundaries and labels are available, aggregate the relevant observations correctly before estimating a quantile. Separate successful and failed request latency where their distributions change the conclusion.

Memory metrics need particular care. Cgroup charge, Linux Docker CLI display after its cache adjustment, RSS, working set and language heap are different views. A working set can include memory beyond the managed heap. Identify cache, native memory, mapped/shared pages and runtime overhead before attributing growth to leaked objects. A flat post-restart sample can conceal the preceding peak.

## Keep configuration separate from observation

CPU requests affect scheduling and request-relative autoscaling. CPU limits can constrain execution. Memory limits and node-pressure decisions have different enforcement paths. Inspect the actual API version, defaults, admission changes, Pod/container scope and runtime support rather than copying a remembered rule from another cluster.

Changing a request may change an HPA percentage without changing a single unit of application work. Changing replicas may lower per-pod CPU while increasing total CPU, memory or database connections. A cost claim needs comparable useful work and the actual billing/capacity model, not just a lower utilization chart.

## Evidence quality

- Refer to raw measurements and retain bounded, redacted excerpts when needed for the requested result. Do not copy secrets or unrelated private data.
- Label synthetic examples, missing historical evidence, estimates and proposed checks explicitly.
- Treat public skills as workflow references, not proof of API or kernel semantics. Verify consequential rules against the responsible project's documentation or source.
- Retain uncertainty when several mechanisms fit. An access denial, empty series or missing event is not automatically evidence that the underlying condition did not occur.
- Evaluate before/after evidence against the original symptom and a plausible regression. Run focused safe checks when implementing a change; if no change has been tested, state the remaining check and keep the conclusion provisional.

## Source map

| Source | What it supports | Scope to verify |
| --- | --- | --- |
| [Docker container stats](https://docs.docker.com/reference/cli/docker/container/stats/) | CLI fields, memory cache adjustment, process/thread counts | Linux versus Windows, Engine/CLI version and producer |
| [Docker resource constraints](https://docs.docker.com/engine/containers/resource_constraints/) | CPU and memory configuration/enforcement concepts | Host kernel, rootless support, actual effective configuration |
| [Docker runtime metrics](https://docs.docker.com/engine/containers/runmetrics/) | Runtime/cgroup measurement paths and identities | cgroup v1/v2 and runtime layout |
| [Linux cgroup v2](https://docs.kernel.org/admin-guide/cgroup-v2.html) | CPU controller counters, memory controls/events, hierarchy | Running kernel, enabled controllers and delegation |
| [Kubernetes resource management](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) | Requests, limits, units, scheduling and memory-backed volumes | Cluster version, admission/defaults and feature availability |
| [Kubernetes resource metrics pipeline](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/) | CPU and memory resource metrics and pipeline scope | Sampling window, runtime integration and API availability |
| [Metrics Server](https://github.com/kubernetes-sigs/metrics-server) | Resource metrics for autoscaling and top; deployment/compatibility limits | Installed version and cluster requirements |
| [Kubernetes HPA](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/) | Request-relative utilization, conditions, missing metrics and scaling behavior | Target type, controller configuration and cluster version |
| [Kubernetes node-pressure eviction](https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/) | Eviction signals and the distinction from container failure | Kubelet settings, node state and events |
| [cAdvisor metric reference](https://github.com/google/cadvisor/blob/master/docs/storage/prometheus.md) | Exported container metric names, types and units | Version, disabled metrics and collector configuration |
| [kube-state-metrics](https://github.com/kubernetes/kube-state-metrics) | Kubernetes object-state metrics | Object state is not runtime CPU or memory usage |
| [Prometheus query functions](https://prometheus.io/docs/prometheus/latest/querying/functions/) | Counter rates, resets and histogram functions | Metric types, labels and Prometheus version |
| [Prometheus histograms and summaries](https://prometheus.io/docs/practices/histograms/) | Quantile aggregation and representation tradeoffs | Classic versus native histograms and bucket compatibility |
| [Brendan Gregg — USE method](https://www.brendangregg.com/usemethod.html) | Resource utilization, saturation and errors as an investigation method | A method for generating hypotheses, not a universal diagnosis |
| [Google SRE — Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/) | Service-level impact, useful monitoring and latency distributions | Adapt the method to the service's actual objectives |

The Docker and Kubernetes reference files add narrower command and lifecycle sources. The public-skills review records upstream revisions and licensing observations separately. No third-party skill text, scripts or installers are bundled.
