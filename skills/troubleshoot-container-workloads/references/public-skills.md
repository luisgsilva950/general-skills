# Reviewed public skills and provenance

**Authorized scope:** Use existing evidence first, then complete the requested safe changes and relevant verification under the boundary in `SKILL.md`. These examples guide the work; they do not authorize actions, override explicit review-only limits, or permit deletion, secret exposure or service disruption.

Reviewed: 2026-11-30. These upstream skills were read as workflow references. The collection's Docker/Kubernetes skill is original synthesis, not an official Docker, Microsoft or Google distribution. No upstream skill text, scripts, configuration templates or installers are bundled.

## Reviewed snapshots

| Upstream material | Reviewed revision | License observed | Useful contribution |
| --- | --- | --- | --- |
| [Docker Compose Patterns](https://github.com/docker/skills/blob/19943770ff36bcc38582d7df221e9c3679072705/skills/docker-compose-patterns/SKILL.md) | `19943770ff36bcc38582d7df221e9c3679072705` | Apache-2.0 | Distinguish startup ordering from readiness; inspect service wiring separately from image builds; use quiet validation to avoid exposing resolved configuration |
| [Docker Build Strategies](https://github.com/docker/skills/blob/19943770ff36bcc38582d7df221e9c3679072705/skills/docker-build-strategies/SKILL.md) | `19943770ff36bcc38582d7df221e9c3679072705` | Apache-2.0 | Separate build dependencies, caching and image composition from other operational questions |
| [Microsoft AKS Troubleshooting](https://github.com/microsoft/skills/blob/47eb3888eb42aef074fcb617931bf6e5934e45d9/.github/plugins/aks-skills/skills/aks-troubleshooting/SKILL.md) | `47eb3888eb42aef074fcb617931bf6e5934e45d9` | MIT | Bind the target, preserve failure evidence, route by symptom and make the conclusion's evidence explicit |
| [Google GKE Workload Scaling Troubleshooting](https://github.com/google/skills/blob/d327a5c5af6559ade3cd12b484606c35c0648b2c/skills/cloud/gke-workload-scaling-troubleshooting/SKILL.md) | `d327a5c5af6559ade3cd12b484606c35c0648b2c` | Apache-2.0 at repository root | Inspect HPA target, conditions and metric availability; distinguish missing metrics from reported zero |

The snapshots were fetched at these revisions and matched the content reviewed. Licensing observations were checked against the respective repository license files and, where present, skill frontmatter. See [Docker LICENSE](https://github.com/docker/skills/blob/19943770ff36bcc38582d7df221e9c3679072705/LICENSE), [Microsoft LICENSE](https://github.com/microsoft/skills/blob/47eb3888eb42aef074fcb617931bf6e5934e45d9/LICENSE), and [Google LICENSE](https://github.com/google/skills/blob/d327a5c5af6559ade3cd12b484606c35c0648b2c/LICENSE). Recheck applicable notices before copying upstream material in a future contribution.

## What this collection deliberately evaluates independently

**Docker build and Compose defaults:** a smaller base image, a fixed health-check interval, an extra health sidecar or a particular restart policy needs a workload-specific reason. Build optimization does not establish reduced runtime RSS or request latency. Inspect existing Compose filenames and configuration before changing them. Preserve existing files and make only the configuration correction justified by the requested compatibility requirement.

**Managed Kubernetes scope:** AKS identity/networking advice and GKE scaling features depend on the actual provider, version and configuration. Do not import cloud credentials, telemetry attribution, blanket namespace defaults or vendor-specific tools into a portable Kubernetes investigation. Confirm the selected target and use capabilities already available.

**Diagnostic certainty:** a generic API error, status label or condition boolean can have several causes. Inspect the condition type, reason, message and correlated evidence. Do not diagnose a firewall solely from an unavailable metrics API or interpret every False HPA condition as failure. Verify consequential rules against Kubernetes and the responsible component's documentation.

**Actions and permissions:** public skills do not authorize privileged debugging, policy changes, installs, restarts or destructive cleanup. Complete the user's authorized safe corrections and relevant checks under the portable boundary. Do not treat an upstream runbook as permission, bypass actual controls, delete resources or risk service disruption. The host must restrict tools and credentials independently of skill text.

**Portability:** this skill can analyze supplied metrics and manifests without the upstream authors' CLIs, MCP servers or helper scripts. Use provider-specific references only when evidence identifies that provider boundary.

## Technical authority remains with the implementation

Use Docker's CLI/Engine documentation and implementation for Docker metric semantics, Linux documentation for cgroup enforcement, Kubernetes documentation for controller behavior, and the actual exporter and Prometheus references for metric names and calculations. Public skills help organize the investigation; they do not replace those sources or an application's own measurements.
