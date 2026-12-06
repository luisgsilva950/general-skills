# Docker investigation and application optimization

**Authorized scope:** Start with existing configuration, status and telemetry. Inspect client, authentication helper and command effects before execution. Complete safe changes and bounded verification within the requested environment under `SKILL.md`; preserve explicit review-only limits and never delete resources, expose secrets or risk service disruption.

Reviewed: 2026-11-30. Original guidance based on primary sources. Check the installed Docker Engine, CLI, host kernel, cgroup version and application runtime before using version-sensitive fields. The commands below are diagnostic examples; they were not executed against a live daemon during authoring.

## Contents

- [Establish the observation boundary](#establish-the-observation-boundary)
- [Collect a small read-only baseline](#collect-a-small-read-only-baseline)
- [Interpret Docker metrics correctly](#interpret-docker-metrics-correctly)
- [Use cgroup evidence for a specific question](#use-cgroup-evidence-for-a-specific-question)
- [Distinguish OOM from other exits](#distinguish-oom-from-other-exits)
- [Connect container symptoms to application work](#connect-container-symptoms-to-application-work)
- [Verify a controlled optimization](#verify-a-controlled-optimization)
- [Separate image optimization from runtime optimization](#separate-image-optimization-from-runtime-optimization)
- [Primary sources](#primary-sources)

## Establish the observation boundary

Identify the failing user operation, container identity, image digest, deployment change and incident window. Record request/job arrival rate, throughput, error rate and latency alongside resource metrics. A busy container may be doing useful work; an idle container may be waiting on a saturated database.

Confirm whether the client targets a local Linux Engine, a remote daemon, rootless Docker, Docker Desktop or Windows containers. Linux cgroup explanations do not automatically apply to Windows containers. In Docker Desktop, the Engine and Linux containers run within a VM; distinguish VM limits and file-sharing behavior from the laptop's physical resources. In WSL 2 mode, inspect the WSL resource boundary rather than assuming Desktop's Hyper-V settings apply. See [Desktop settings](https://docs.docker.com/desktop/settings-and-maintenance/settings/).

Read the current context and pass the confirmed target explicitly; avoid changing shared context defaults. Do not turn a request to investigate one service into an inventory of every host, environment variable or secret. Begin with scoped observations, then complete requested safe code or configuration corrections and relevant verification. Keep live remediation within its authorized environment.

## Collect a small read-only baseline

Replace the illustrative context and target with the confirmed Docker context and container name or ID. Prefer the immutable ID once resolved, because deployment tools can replace a container while retaining its name.

```bash
target_docker_context='observed-context'
target_container='app-web-1'
docker context show
docker --context "$target_docker_context" version --format 'client={{.Client.Version}} server={{.Server.Version}}'
docker --context "$target_docker_context" info --format 'os={{.OperatingSystem}} kernel={{.KernelVersion}} cgroup={{.CgroupVersion}} driver={{.CgroupDriver}} cpus={{.NCPU}} memory={{.MemTotal}}'
docker --context "$target_docker_context" inspect --type container --format 'id={{.Id}} image={{.Image}} started={{.State.StartedAt}} finished={{.State.FinishedAt}} status={{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}} restarts={{.RestartCount}}' "$target_container"
docker --context "$target_docker_context" inspect --type container --format 'memory={{.HostConfig.Memory}} reservation={{.HostConfig.MemoryReservation}} memory_swap={{.HostConfig.MemorySwap}} nano_cpus={{.HostConfig.NanoCpus}} quota={{.HostConfig.CpuQuota}} period={{.HostConfig.CpuPeriod}} cpuset={{.HostConfig.CpusetCpus}} pids_limit={{.HostConfig.PidsLimit}}' "$target_container"
docker --context "$target_docker_context" inspect --type container --format 'health={{if .State.Health}}{{.State.Health.Status}}{{else}}not-configured{{end}} log_driver={{.HostConfig.LogConfig.Type}} restart_policy={{.HostConfig.RestartPolicy.Name}}' "$target_container"
docker --context "$target_docker_context" stats --no-stream --format '{{json .}}' "$target_container"
docker --context "$target_docker_context" logs --since 15m --tail 200 --timestamps "$target_container"
```

These commands deliberately select fields instead of dumping `docker inspect` or `docker compose config`, which can expose resolved environment values. Logs can still contain private data: inspect only the relevant interval and redact before sharing. Avoid `docker logs --details` unless its extra attributes are necessary and safe. Check the [inspect](https://docs.docker.com/reference/cli/docker/container/inspect/) and [logs](https://docs.docker.com/reference/cli/docker/container/logs/) references for the installed version.

A single `--no-stream` sample cannot establish a trend or peak. Use existing time-series monitoring when available. Otherwise collect a short, explicitly bounded sequence with timestamps at an interval suitable for the symptom; record any sampling gaps and container replacement. Do not install a monitoring stack just to obtain a first baseline.

To investigate an exit or restart, query a bounded, timezone-explicit event interval. Replace the example timestamps with the incident interval:

```bash
docker --context "$target_docker_context" events \
  --since '2026-11-30T18:00:00Z' --until '2026-11-30T18:15:00Z' \
  --filter type=container --filter "container=$target_container" \
  --format '{{.TimeNano}} {{.Action}} {{.Actor.ID}}'
```

Formatting only the timestamp, action and identity avoids copying event attributes unnecessarily. Docker's recent event history is limited; an empty result is not proof that an earlier OOM or kill never occurred. Record available evidence with its identity and interval. Preserve failure evidence before any authorized runtime action; do not delete or recreate containers or risk a disruptive restart. See [Docker events](https://docs.docker.com/reference/cli/docker/system/events/).

## Interpret Docker metrics correctly

| Signal | Interpretation | Check before acting |
| --- | --- | --- |
| Linux CLI CPU percentage | Approximately 100% represents one logical CPU's execution capacity under the CLI's accounting; multithreaded/multiprocess use can exceed 100% | Compare with effective quota, CPU affinity and host/VM capacity; do not call 50% “half the quota” automatically |
| CLI memory usage | On Linux, Docker subtracts an inactive-file cache measure; raw Engine API usage is different | Identify the exact exporter and cgroup version before comparing dashboards |
| Memory limit/percentage | The reported capacity boundary and ratio; without a container limit this can reflect host/VM memory | Check actual enforcement, ancestor limits, peaks, pressure and required headroom |
| NET I/O and BLOCK I/O | Byte counters, not transfer rates or latency | Calculate deltas over elapsed time; account for resets and missing samples |
| PIDS | Processes and kernel threads/tasks | Inspect process/thread topology before diagnosing a process leak |

On cgroup v1, the modern Linux CLI cache subtraction uses `total_inactive_file`; on v2 it uses `inactive_file`. Do not treat this display as application heap, process RSS or the exact accounting used to enforce a memory limit. See [Docker stats](https://docs.docker.com/reference/cli/docker/container/stats/).

Interpret unset and sentinel configuration values using the resource documentation. In particular, Docker's `--memory-swap=0` is treated as unset; a positive `--memory-swap` describes combined memory and swap, not swap alone. Do not infer an effective container swap budget from `free` inside the container. See [resource constraints](https://docs.docker.com/engine/containers/resource_constraints/).

The Linux CLI CPU calculation uses changes in container and system CPU time, multiplied by online CPU count. Check the matching release's [Docker CLI implementation](https://github.com/docker/cli/blob/master/cli/command/container/stats_helpers.go) when denominators are unclear. For example, about 45% CPU with an effective 0.5-CPU quota is near 90% of that quota, not evidence of abundant container headroom. That arithmetic still does not prove CPU causes the reported latency; short bursts and quota throttling need their own evidence.

For network or disk, compare `counter_end - counter_start` over the same interval as application activity. A large lifetime total cannot establish current saturation. A low byte rate cannot rule out slow individual requests, metadata operations, network timeouts or storage latency. Missing accounting is unknown, not zero.

## Use cgroup evidence for a specific question

Do not assume `/sys/fs/cgroup/docker/<id>` is the correct directory. Locate the container's effective cgroup in the daemon host's mount and PID namespaces, using the runtime's configuration and the process's cgroup membership. A PID returned by a remote Engine is not a PID on the client's laptop. A path visible inside a private cgroup namespace may be relative to a different root. [Docker runtime metrics](https://docs.docker.com/engine/containers/runmetrics/) documents version- and driver-dependent layouts.

Use the existing host interface to read only the resolved files needed for the hypothesis. A required active diagnostic must stay within actual permissions and authorized scope; do not change namespace mounts or bypass isolation to collect evidence. On cgroup v2:

| Question | Relevant files and fields |
| --- | --- |
| Is CPU quota involved? | `cpu.max`; deltas of `cpu.stat` usage and throttling fields |
| Is memory pressure or an OOM involved? | `memory.current`, `memory.max`, `memory.high`, `memory.stat`, `memory.events`; use local versus hierarchical counters deliberately |
| Is storage work accumulating? | `io.stat` and available I/O pressure accounting, correlated with device/application latency |
| Are tasks approaching a limit? | `pids.current`, `pids.max`, `pids.events` |

For `cpu.max`, quota divided by period gives CPU-equivalent bandwidth; `max` means no limit at that level. Ancestors may still constrain the workload. Compare counter deltas for the same cgroup lifetime. A ratio of throttled periods to total periods measures periods with throttling, not percentage of wall-clock time lost. Preserve units and check the running kernel's hierarchy semantics. `memory.events` counters such as `high`, `max`, `oom` and `oom_kill` describe different events. See the [kernel cgroup v2 reference](https://docs.kernel.org/admin-guide/cgroup-v2.html).

For cgroup v1, use its controller-specific files and documented units rather than renaming v2 paths. Do not change the host's cgroup mode to investigate a container. For rootless Docker, resource controls depend on supported cgroup/systemd delegation; configuration values alone do not prove enforcement. Inspect the actual environment using [rootless resource guidance](https://docs.docker.com/engine/security/rootless/tips/#limiting-resources).

If host metrics are inaccessible, use the existing exporter or request the specific missing observation. Do not add privileged containers, mount the Docker socket, change security policy or enter host namespaces merely to bypass the access boundary.

## Distinguish OOM from other exits

Exit 137 is consistent with SIGKILL, including manual kills and forced shutdowns. It is not sufficient to diagnose an application memory leak. Correlate the container state, restart timestamp, available `oom`/`die` events, cgroup counters and authorized host evidence. Read [Docker exit-signal examples](https://docs.docker.com/reference/cli/docker/container/ls/#filter-by-exit-signal).

Differentiate a container memory limit, host/VM memory exhaustion, an application exception and a process terminated after a shutdown timeout. Capture whether the same container restarted or the deployment created a replacement. A metric gap after restart can hide the actual peak.

If memory grows, compare the same workload phase over time. Separate startup/warm-up, bounded cache growth, concurrency-driven live data, file cache, native allocations and retained application objects. Inspect allocation/retention profiles when that distinction matters. If none exist, collect a bounded profile only when safe and within scope; otherwise state the missing observation. A larger limit may be a justified mitigation, but applying it does not establish that the growth mechanism was corrected.

Health status is a separate signal from process exit. Inspect the health check's actual command, timing and failure history only when needed, without dumping sensitive command arguments. A standalone Docker [health check](https://docs.docker.com/reference/dockerfile/#healthcheck) reports health; do not assume it has Kubernetes liveness-probe restart semantics or that a [restart policy](https://docs.docker.com/engine/containers/start-containers-automatically/) responds to every unhealthy status.

## Connect container symptoms to application work

| Observed pattern | Discriminating evidence | Small change to evaluate within scope |
| --- | --- | --- |
| CPU near quota, rising request latency and throttling | Retained CPU profile, request mix, quota intervals, actual backlog | Propose reducing a measured hot path or adjusting capacity with a stated budget |
| Low CPU with slow requests | Database checkout wait, query time, lock wait, DNS/connect/TLS time, dependency latency | Propose correcting the measured wait or bounding concurrency; extra workers may amplify it |
| Memory rises with in-flight jobs | Per-job working set, batch size, retained results, overlapping executions | Propose smaller batches/concurrency or streaming where it preserves the contract |
| Increasing thread count without increased throughput | Existing thread/stack evidence, queues, pool limits | Propose bounding or reusing the responsible pool rather than raising every limit |
| Storage/network counters rise during latency spikes | Device/request latency, retransmits, DNS failures, logging volume, mounts | Propose a correction to the measured path; byte volume alone does not choose the remedy |

For Rails/Puma, inspect worker processes, per-process threads, Ruby implementation, request queueing and database connection checkout. MRI's GVL and I/O waiting change what additional threads can achieve; do not apply a universal worker formula. Count potential database connections across all web and job processes, roles and database pools. A connection pool sized for one process is not a total database budget. See [Puma configuration](https://puma.io/puma/file.README.html).

For Active Job/Solid Queue, correlate oldest-job age and completion rate with worker concurrency, queue database pressure and downstream limits. A larger worker count can increase memory and database contention without improving completion rate. Inspect the installed [Solid Queue configuration](https://github.com/rails/solid_queue) rather than assume process/thread defaults.

For Python, distinguish CPU work from blocking calls in an async path. Inspect event-loop delay, database/HTTP pools and process count before adding workers. An async declaration does not make a blocking function nonblocking. Use [asyncio development guidance](https://docs.python.org/3/library/asyncio-dev.html) to interpret diagnostic output or choose a bounded check within the authorized environment. Inspect debug-mode overhead and data handling before enabling it.

For React, establish what the container actually runs. A static asset server, development server and Node SSR application have different bottlenecks. Browser rendering cost is not automatically visible in container CPU. For SSR, investigate server rendering, event-loop delay and dependencies; for static serving, inspect asset delivery and caching at the actual serving layer. Follow the [Node event-loop guidance](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop) where Node is the relevant process.

## Verify a controlled optimization

State one falsifiable change: observed signal, suspected mechanism, smallest correction, expected user-visible effect and recovery criterion. Save a result or plan when it is part of the requested work. For example: “At the same export arrival rate, reduce concurrent exports from eight to four; expect lower peak memory without violating the completion-time target.” The values are illustrative, not defaults.

Compare the same workload, input size, image/runtime versions and interval. Include throughput, latency percentiles, errors, queue age, CPU-equivalent use, memory peaks and resource cost, with warm-up separate. Use existing comparison results when sufficient; otherwise run bounded safe checks in the authorized environment. Lower memory obtained by doing less work is not automatically an improvement.

Design verification around one material factor at a time, a representative authorized environment, comparison duration and recovery criteria. Inspect build scripts, image sources, resource demand and cleanup before running checks. Report actual results and identify predicted improvements that remain unverified.

Do not prune or delete resources, drop stored data, or run restarts or migrations that risk data loss or service disruption. Do not recommend unlimited memory, disabled CPU quotas or a move to Kubernetes as generic optimization. A resource change needs supporting evidence, environment-specific authorization and meaningful verification.

## Separate image optimization from runtime optimization

Multi-stage builds can exclude build tooling from the final image. Smaller images can reduce transfer/storage work and sometimes improve startup paths, but image size does not directly measure application heap or steady-state latency. Inspect pull-time, startup-to-ready and runtime measurements separately; gather missing measurements only through safe, scoped checks when needed for the authorized change. Use [multi-stage build guidance](https://docs.docker.com/build/building/multi-stage/) only for the build problem it solves.

Before a base-image change, inspect native dependencies, architecture, libc compatibility, certificate/timezone needs and measurements. Build or pull only what the authorized task requires after inspecting image provenance and build effects. A smaller alternative alone is insufficient reason to recommend a replacement. For local Docker Desktop I/O, distinguish a host bind mount from VM-local storage before attributing overhead to the application. Preserve deployment constraints; production may not use the same storage path.

## Primary sources

- [Docker stats](https://docs.docker.com/reference/cli/docker/container/stats/): CLI accounting and available fields.
- [Docker CLI statistics implementation](https://github.com/docker/cli/blob/master/cli/command/container/stats_helpers.go): inspect the installed release's CPU calculations.
- [Docker runtime metrics](https://docs.docker.com/engine/containers/runmetrics/): cgroup versions and locating metrics.
- [Docker resource constraints](https://docs.docker.com/engine/containers/resource_constraints/): CPU quota, affinity, memory and swap settings.
- [Linux cgroup v2](https://docs.kernel.org/admin-guide/cgroup-v2.html): field semantics, units, hierarchy and event counters.
- [Docker inspect](https://docs.docker.com/reference/cli/docker/container/inspect/), [logs](https://docs.docker.com/reference/cli/docker/container/logs/) and [events](https://docs.docker.com/reference/cli/docker/system/events/): targeted collection.
- [Docker exit signals](https://docs.docker.com/reference/cli/docker/container/ls/#filter-by-exit-signal): reasons for exit 137 beyond OOM.
- [Rootless Docker](https://docs.docker.com/engine/security/rootless/tips/#limiting-resources) and [Docker Desktop settings](https://docs.docker.com/desktop/settings-and-maintenance/settings/): enforcement and observation boundaries.
- [Puma](https://puma.io/puma/file.README.html), [Solid Queue](https://github.com/rails/solid_queue), [asyncio](https://docs.python.org/3/library/asyncio-dev.html) and [Node.js](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop): runtime-specific investigation.
- [Docker multi-stage builds](https://docs.docker.com/build/building/multi-stage/): distinguish build artifact optimization from runtime resource use.
