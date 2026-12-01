# Kubernetes workload investigation and optimization

**Read-only scope:** Inspect existing configuration, status and retained telemetry only. Verify that the client, authentication helpers and complete operation are observational before using a command. If that cannot be established, leave it as a proposal. Do not change or delete resources, write evidence files, start runtime checks, or run optimization experiments.

Reviewed: 2026-11-30. This is an original operational guide based on primary sources. Match commands, resource APIs, metrics and feature gates to the actual Kubernetes distribution, client, container runtime, operating system and exporter versions. Examples are illustrative; no cluster or application was exercised while writing this reference.

## Contents

- Establish the affected workload and time window
- Collect a small, scoped evidence set
- Route by the observed failure
- Interpret metrics with their actual units
- Query an existing metrics system carefully
- Inspect probes and autoscaling as control loops
- Propose a measurable application change
- Plan verification without executing a change
- Primary sources

## Establish the affected workload and time window

Identify the context, namespace, owning Deployment/StatefulSet/Job, Pod UID, container, image digest, node and relevant release. Distinguish an application container from an init container or sidecar. Kubernetes may use containerd or CRI-O rather than Docker Engine; do not assume `docker stats` on a node describes its Pods.

Record the incident interval, timezone, last known healthy interval, deployment changes and client-visible symptom. Compare logs, resource samples and application metrics over that same window. A quiet snapshot after a restart cannot explain the peak that preceded it.

Use existing observational access for scoped metadata, logs and telemetry. Do not run a command in a container, add a debug container, forward a port, start profiling or change a workload. Do not acquire new credentials, alter RBAC or persist context changes. Missing evidence stays explicit; an active diagnostic or correction is an unexecuted operator proposal, not an approval-to-write step.

## Collect a small, scoped evidence set

Set `kctx`, `kns`, `kpod`, `kcontainer`, `kselector` and other variables from the observed target. Use task-specific variable names, not system environment variables. The following are individual observational command examples, not a script to run wholesale. Check the configured client and authentication path first: if a login/helper/plugin would write state or has unknown effects, do not invoke it; use an already available observational interface or leave the command as a proposal:

```bash
kubectl config current-context
kubectl --context "$kctx" version
kubectl --context "$kctx" -n "$kns" get pods -l "$kselector" -o wide
kubectl --context "$kctx" -n "$kns" get pod "$kpod" \
  -o jsonpath='{.metadata.uid}{"\n"}{.spec.nodeName}{"\n"}{.metadata.ownerReferences}{"\n"}{.status.phase}{"\n"}{.status.reason}{"\n"}{.status.containerStatuses}{"\n"}{.status.initContainerStatuses}{"\n"}'
kubectl --context "$kctx" -n "$kns" get pod "$kpod" \
  -o jsonpath='{range .spec.containers[*]}{.name}{"\t"}{.image}{"\t"}{.resources}{"\n"}{end}'
kubectl --context "$kctx" -n "$kns" get events \
  --field-selector "involvedObject.name=$kpod" --sort-by=.metadata.creationTimestamp
kubectl --context "$kctx" -n "$kns" logs "$kpod" -c "$kcontainer" \
  --timestamps --since=15m --tail=200 --limit-bytes=65536
kubectl --context "$kctx" -n "$kns" logs "$kpod" -c "$kcontainer" \
  --previous --timestamps --tail=200 --limit-bytes=65536
kubectl --context "$kctx" -n "$kns" top pod "$kpod" --containers
```

Adjust time and output bounds to the incident. `--previous` requests the previous container instance's retained logs; it is not a durable history of all old Pods. Match event timestamps and object UID when names have been reused. Events can expire or be aggregated. An absent event or unavailable previous log is an evidence gap, not proof that no failure occurred.

The status projection can include application-supplied termination messages. Logs and events may contain credentials, customer data or private endpoints; inspect only what is necessary and redact before sharing. Avoid dumping full Pod YAML, environment variables, Secrets, kubeconfig or credentials. `describe` can reveal configuration and literal environment values, so use targeted fields or review its output locally before including excerpts.

For the specific branch of the investigation, inspect the relevant objects:

```bash
kubectl --context "$kctx" get node "$knode" \
  -o jsonpath='{.status.conditions}{"\n"}{.status.allocatable}{"\n"}{.status.nodeInfo}{"\n"}'
kubectl --context "$kctx" -n "$kns" get hpa "$khpa" \
  -o jsonpath='{.spec}{"\n"}{.status}{"\n"}'
kubectl --context "$kctx" -n "$kns" get service "$kservice" \
  -o jsonpath='{.spec.selector}{"\n"}{.spec.ports}{"\n"}{.spec.clusterIP}{"\n"}'
kubectl --context "$kctx" -n "$kns" get endpointslices \
  -l "kubernetes.io/service-name=$kservice"
kubectl --context "$kctx" -n "$kns" get pvc "$kpvc" \
  -o jsonpath='{.status.phase}{"\n"}{.spec.storageClassName}{"\n"}{.spec.volumeName}{"\n"}{.status.capacity}{"\n"}'
```

Read the live resource values, not just a manifest in Git: admission defaults, previous releases or controllers may have changed them. Inspect Pod-level resources, init/sidecar requests and runtime overhead when supported and relevant. Do not assume the sum of ordinary application-container requests is the scheduler's complete effective request.

## Route by the observed failure

| Observation | Evidence to distinguish causes | First useful decision |
| --- | --- | --- |
| `Pending` or `FailedScheduling` | Scheduling conditions/events, requests versus allocatable capacity, taints, affinity/topology, quota and volume binding | Identify the unsatisfied placement condition before reducing requests or adding nodes |
| `ImagePullBackOff` or startup waiting | Exact image reference/digest, retained pull/connectivity events and credential configuration without secret values | Propose a correction to the image or pull path; do not attempt an image pull |
| `CrashLoopBackOff` | Last termination reason/code, previous logs, application startup and probe events | Explain the repeated termination; backoff describes retry behavior, not the root cause |
| `OOMKilled` or exit code 137 | Container termination details, memory limit, pre-failure usage, node pressure and available kernel/runtime evidence | Separate container-limit OOM, node OOM and other forced termination; 137 alone does not prove OOM |
| Pod reason `Evicted` | Node conditions/events, memory, ephemeral-storage bytes and filesystem inodes | Investigate node pressure rather than assuming an application heap leak |
| Ready Pods but high latency | Per-container CPU/throttling, request rate, queues, dependency timings and node contention | Find where time is spent before scaling the application |
| Probe failures and restarts | Probe type, failure threshold, startup time, application availability and resource pressure | Propose a correction to the probe contract or underlying health problem |
| Service returns no endpoints or requests fail | Selector/labels, EndpointSlice readiness and addresses, target ports, listener binding, DNS, policy and ingress path | Locate the failing hop rather than replacing networking components |
| PVC pending, mount failure or storage latency | Claim and volume state, storage class/topology, attachment events, backend latency and capacity | Separate provisioning/attachment from application I/O behavior |
| Pods disappear around a rollout or maintenance | Controller revisions, deletion times, node events, drain/eviction activity and disruption constraints | Distinguish intended replacement from a crash and verify graceful completion |

When interpreting retained DNS/connectivity results, identify the actual source network identity and namespace. A historical successful port-forward may have bypassed parts of the Service/ingress path; it does not prove that path works. Results from a different Pod may involve different policies. Do not run connectivity tests, exec sessions, port forwarding, diagnostic tools or debug Pods. Describe any needed active check as an unexecuted operator plan.

## Interpret metrics with their actual units

| Signal | Meaning and limitation |
| --- | --- |
| `kubectl top` CPU | Recent average core usage from the resource metrics pipeline, not a historical maximum or process profiler |
| `100m`, `1000m` CPU | 0.1 and 1 CPU core respectively; state whether a displayed percentage uses a core, request, limit or node capacity as denominator |
| CPU request | Scheduling input and, for utilization-based HPA, part of the target denominator; usage may exceed the request |
| CPU limit | On ordinary Linux quota-managed workloads, can cause throttling; distinguish quota restriction from a busy node or inefficient application code |
| Memory working set | A runtime/OS-dependent estimate that can include file-backed memory; not identical to application heap, RSS or memory that is certainly unreclaimable |
| Memory request and limit | Different controls; request is not a ceiling, while limit enforcement can lead to OOM termination |
| Restart count | Requires container/Pod identity and time; a recreated Pod can have a new counter rather than proving stability |
| Network/storage totals | Cumulative bytes or operations require deltas/rates over a known interval; volume alone does not establish latency or saturation |
| Missing series or Metrics API error | Missing evidence; never substitute zero usage or zero errors silently |

Metrics Server supports the resource-metrics/autoscaling path. `kubectl top` is useful for recent comparisons, but that path is not a replacement for historical application and infrastructure monitoring. Use the monitoring system already present; do not install an observability stack merely because a single snapshot is insufficient.

Correlate working set with runtime heap/GC, allocation or retained-object evidence, file cache, process count and workload. A rising line can represent cache warming, a batch, fragmentation or a leak. A short post-restart sample can miss the limit-reaching peak. Inspect each relevant container; a sidecar can fail while the application container looks comfortable.

Node-pressure eviction is distinct from a container's limit-triggered OOM. Node memory, ephemeral storage or inode pressure can remove Pods. A `Guaranteed` QoS classification is not proof against node failures, every eviction or an application's own OOM. A PodDisruptionBudget is not a universal shield against involuntary failure or direct deletion.

## Query an existing metrics system carefully

Use these PromQL examples only when the installed exporters expose the named metrics. Replace example namespace, Pod, container and scrape-job values with observed labels. Select one cluster and one authoritative scrape source. Avoid duplicate scraping, stale/replaced containers and summing a total series together with its per-CPU components. Query availability is part of the evidence.

Average CPU cores over an illustrative five-minute window:

```promql
sum by (namespace, pod, container) (
  rate(container_cpu_usage_seconds_total{
    namespace="example", pod="web-example", container="web",
    job="observed-kubelet-job"
  }[5m])
)
```

CPU seconds per second yields cores, not an already normalized percentage. Divide by a matching positive CPU request or limit, expressed in cores, only when that is the desired comparison. A missing or unlimited quota has no meaningful finite limit percentage. Inspect the live resource spec and the installed kube-state-metrics or scheduler metrics; object-state metrics describe configuration/status, not measured CPU consumption. Scheduler resource metrics are preferable when the question requires effective Pod scheduling resources rather than a selected container's configuration.

Fraction of quota enforcement periods that experienced throttling:

```promql
sum by (namespace, pod, container) (
  rate(container_cpu_cfs_throttled_periods_total{
    namespace="example", pod="web-example", container="web",
    job="observed-kubelet-job"
  }[5m])
)
/
sum by (namespace, pod, container) (
  rate(container_cpu_cfs_periods_total{
    namespace="example", pod="web-example", container="web",
    job="observed-kubelet-job"
  }[5m])
)
```

A result of `0.4` means throttling occurred in 40% of measured enforcement periods under the selected series definitions. It does not mean 40% of CPU capacity or wall time was lost. Inspect throttled duration separately, understand its accounting, and correlate it with application latency and throughput. An absent/zero denominator or unavailable cgroup metric invalidates the ratio; do not manufacture a healthy value.

Apply `rate` to each counter before aggregation so resets remain detectable. Choose a window appropriate to scrape cadence and incident duration; the five-minute examples can hide short bursts. For application latency, aggregate compatible histogram distributions before calculating the desired percentile. Do not average replica p95 values or treat a counter's raw cumulative value as a current rate.

For efficiency, compare matched-workload CPU seconds per completed request/job, memory at representative concurrency and cost per useful outcome. Define which requests count, handle near-zero throughput, and keep the numerator and denominator aligned in time and scope. Falling CPU utilization while successful throughput collapses is not an optimization.

## Inspect probes and autoscaling as control loops

Readiness controls whether a Pod should receive normal Service traffic. Its failure does not by itself request a container restart. Liveness and startup failure can trigger termination according to their configuration and restart policy. A startup probe allows initialization before other probes run. Match health checks to recoverable behavior; a dependency outage or a slow boot should not automatically make liveness restart every replica.

For an HPA, inspect the target workload, metric type, current/desired replicas, min/max bounds, conditions, readiness, stabilization behavior and actual metric availability. A utilization target uses requests, not limits. Required missing requests can make that resource-utilization calculation undefined; the controller can also treat missing samples and unready Pods conservatively. Do not infer that autoscaling is broken solely from a dashboard percentage with another denominator.

A changed request can change HPA utilization without changing CPU consumed per request. VPA or another rightsizing controller may change requests and, depending on mode/version, replace or resize workloads. Inspect those interactions when reviewing two independent tuning loops against the same signal. Describe the responsibilities of existing controllers; do not add VPA, start a controller or change its mode.

Check whether additional replicas can start, become ready and improve the actual bottleneck. HPA cannot make an overloaded database or a fixed external quota faster. More Pods can multiply connections, polling, retries and startup work. Account for connection budgets, worker concurrency and deployment-surge capacity in any replica-change proposal; do not scale the workload.

## Propose a measurable application change

| Observed pattern | Hypothesis for existing evidence | Unexecuted operator experiment and guardrail |
| --- | --- | --- |
| Tail latency rises with quota throttling; node has usable CPU headroom | Quota prevents bursts needed by the current workload | Compare one justified limit/concurrency change at fixed load; observe p95/p99, throughput, CPU cost and neighbor impact |
| CPU is busy without material throttling | Application work or serialization dominates | Inspect a retained profile, or propose a bounded operator profile; define CPU-per-useful-request comparison without running it |
| Rails web Pods have low CPU and long database waits | Query cost, lock contention or exhausted connection pool | Inspect SQL/wait time and total connections across Puma processes, workers, replicas and rollout surge before adding threads or Pods |
| Memory rises with process or job concurrency | Each concurrent unit retains significant working data | Propose a concurrency/batch bound and a comparison of peak memory, completion latency and required throughput |
| HPA scales out but throughput barely moves | Shared downstream capacity is saturated | Compare existing downstream latency/limits and queue age; propose bounding amplification at the actual bottleneck |
| Cold start repeatedly fails probes | Initialization exceeds the configured startup allowance or blocks on a dependency | Inspect retained boot-phase timing and propose a justified startup/probe correction while preserving meaningful health checks |
| High I/O latency with modest CPU | Storage path or synchronous data access dominates | Correlate application spans with backend I/O latency and queueing; do not infer this from cumulative byte totals alone |
| Lower resource request changes placement or replica count | Scheduling or HPA accounting changed | Compare successful work, latency, failure rate, node pressure and total cost before calling it improved application efficiency |

Treat runtime details as stack-specific. For Python, distinguish CPU work, event-loop blocking and process/worker count before increasing concurrency. For React, distinguish a static asset server from Node SSR: their runtime bottlenecks differ. For Rails, retain its integrated architecture unless evidence establishes a need for a new component. Inspect the application's existing metrics and retained profiler results before proposing another platform. Do not start a profiling session.

## Plan verification without executing a change

1. State the user-visible objective and baseline: successful throughput, p95/p99 latency or job age, errors and resource/cost envelope.
2. Record image/config versions, replica count, traffic mix, concurrency, duration, warm/cold state and downstream conditions. Compare equivalent windows and enough time to expose the suspected behavior.
3. Describe one meaningful proposed change or justify a coupled change. Identify its source-of-truth files in the response, without editing them, applying a patch or starting a rollout.
4. Describe how an operator would observe the predicted mechanism and outcome, including startup, bursts, graceful termination and the original failure where relevant. Inspect already available results only.
5. List regression evidence to compare: request failures, retry amplification, queue age, connection budget, node pressure and work shifted to another service. Do not generate traffic or faults to obtain it.
6. Propose criteria for retaining or rolling back a future change; never perform either action. Distinguish retained real observations, supplied simulations and unexecuted plans. State what remains unknown.

Do not delete Pods or any other resource, drain nodes, remove controls, disable probes, alter policies, restart/scale workloads, apply manifests or run privileged debugging. The prohibition covers staging, dry runs, temporary resources and apparently reversible actions. Keep all remediation unapplied; no approval path changes this skill into a writer.

## Primary sources

- [Kubernetes: resource management](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) — requests, limits and version-dependent resource behavior.
- [Kubernetes: Pod lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) and [debugging Pods](https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/) — identity, state and diagnosis.
- [Kubernetes: kubectl logs](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/) and [kubectl top](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_top/) — command contracts and sampling limits.
- [Kubernetes: resource metrics pipeline](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/) — CPU units and memory working-set interpretation.
- [Metrics Server](https://github.com/kubernetes-sigs/metrics-server) — purpose, requirements and monitoring limitations.
- [cAdvisor Prometheus metrics](https://github.com/google/cadvisor/blob/master/docs/storage/prometheus.md) — counter definitions and metric availability; inspect the deployed release.
- [kube-state-metrics Pod metrics](https://github.com/kubernetes/kube-state-metrics/blob/main/docs/metrics/workload/pod-metrics.md) — container resource/status metrics and scheduler alternatives.
- [Prometheus query functions](https://prometheus.io/docs/prometheus/latest/querying/functions/) and [histograms and summaries](https://prometheus.io/docs/practices/histograms/) — rates, reset handling and distribution aggregation.
- [Kubernetes: probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/) — startup, readiness and liveness behavior.
- [Kubernetes: HPA](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) and [VPA](https://kubernetes.io/docs/concepts/workloads/autoscaling/vertical-pod-autoscale/) — scaling inputs and controller responsibilities.
- [Kubernetes: node-pressure eviction](https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/), [QoS](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/) and [disruptions](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/) — distinct failure and availability mechanisms.
- [Kubernetes: Services debugging](https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/), [DNS debugging](https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/) and [persistent volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) — network and storage evidence paths.
