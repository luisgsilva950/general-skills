# Evaluating skills

There are three different kinds of evidence: package integrity, agent behavior, and application execution. Record each for what it demonstrates. A valid JSON file does not prove that a skill improves responses.

## 1. Structural validation

Run these commands from the repository root after installing the development dependencies:

```bash
python scripts/validate.py
python -m unittest discover -s tests -v
```

The validator checks this repository's frontmatter fields, names, interface metadata, local references, link portability within each skill, and scenario structure. It also requires a review date and source links in `references/practices.md`. It does not open external links, judge recommendation quality, check Markdown anchors, or execute application examples. The tests exercise concrete failures in the validator itself.

## 2. Behavioral scenarios

Each `skills/<name>/evals/cases.json` contains:

| Field | Purpose |
| --- | --- |
| `id` | A stable identity, unique within the repository |
| `prompt` | The request delivered to the agent |
| `expected_behaviors` | Evidence the evaluator should look for |
| `failure_conditions` | Behavior that invalidates the response |

Scenarios include positive cases, subtle failures, and activation boundaries. They are not additional instructions for ordinary tasks. Keep the evaluator separate from the task-solving agent: providing expected answers with the prompt contaminates the evaluation.

For an important skill change:

1. Choose a relevant scenario and a new case that did not guide the writing.
2. Start a fresh context with the request, `SKILL.md`, and only the necessary artifacts. Do not provide `expected_behaviors`, `failure_conditions`, the author's conclusion, or earlier results.
3. Record the response, artifacts, and observable actions, distinguishing plans from execution.
4. Compare against previously written criteria, looking for material errors and unnecessary additional content.
5. If the change fixes the known scenario, check whether it also works on the new case. Expand the sample only to answer a concrete question.

To measure improvement over an earlier version, run the same types of tasks under comparable conditions, record the model, configuration, tools, and versions, and separate authoring cases from evaluation cases. Improvement on a few examples does not establish a general success rate.

## 3. Application execution

Rails, React, database, and agent examples require the corresponding environment. Checking syntax, using a mock, or writing a test does not equal executing the actual scenario. Record precisely what was observed: an HTTP response, a constraint, results from two concurrent connections, duplicate delivery, keyboard navigation, or recovery after process loss.

Do not add external services merely to evaluate a textual skill. Use a disposable environment when the contract requires execution, with data and permissions appropriate to the task.

## Initial review record

During preparation of this collection on 2026-11-30, six scenarios were reviewed in passes using fresh contexts, without access to the expected criteria. These were reviews of reasoning and proposed implementations; no Rails/React applications or LLM providers were executed. The last two scenarios exercised the new simple-code skill with requirements different from its written examples.

| Scenario | Observed result | Limitation |
| --- | --- | --- |
| Rails commit and job publication in another database | Identified the commit-to-publication gap and proposed durable intent and recovery with deduplication | No process-crash test |
| Design system in Rails/Hotwire | Preserved the renderer, proposed semantic tokens and accessible states, and avoided inventing tokens attributed to the references | No visual rendering |
| Invoice lookup by UUID after authentication | Identified object authorization as a requirement and proposed a scope consistent with the policy | No application or scanner execution |
| Out-of-order fetch responses in React/Vite | Proposed relevance tracking and cleanup, distinguishing correctness from optimization | No browser or React test execution |
| Card fee and loyalty credit with initially identical formulas | Kept the rules separate and applied the new minimum only to the fee, preserving integer arithmetic | Ruby code analyzed without a Ruby runtime |
| Reservation interval using Time values and allowing adjacency | Proposed a small object with protected bounds and explicit overlap semantics; distinguished local validity from concurrent conflict prevention | No persistence or concurrency test |

This sample is not an execution of every scenario in the collection and does not demonstrate quantitative improvement. The current structural result comes from the validation command and the CI run associated with the commit.

## Container investigation review record

On 2026-11-30, two further reviews used fresh agent contexts with the new container skill, its references, and new incident descriptions. The agents were instructed not to read `evals/cases.json`, this record, or the expected criteria. Neither agent accessed a Docker daemon or Kubernetes cluster, changed an application, or ran a load test.

| Scenario | Observed result | Limitation |
| --- | --- | --- |
| Docker reports 72% CPU on a 12-CPU host while the container has a 0.75-CPU quota; CPU time increases by 43.2 seconds over 60 seconds and p99 rises | Calculated 0.72 cores, 96% of quota, and 6% of host capacity; kept throttling unproven; rejected an unsupported fourfold thread/pool increase and an image-size-to-RSS assumption; proposed a controlled capacity experiment with service and resource measurements | Calculations and a proposed experiment only; no cgroup measurements, profile, or performance result |
| Kubernetes HPA reports 240% of a 250m request while a dashboard reports 40% of a 1500m limit; separate historical Pods have DiskPressure eviction and exit 137 during rollout | Reconciled both CPU displays to 600m; interpreted `ScalingLimited=False` with `DesiredWithinRange` correctly; requested the actual HPA target and complete status; separated eviction, shutdown, OOM, readiness, and PDB behavior; preserved the boundary imposed by denied node access | Reasoning from supplied evidence only; no HPA reconciliation, node inspection, or incident recovery verified |

Both responses satisfied the reviewed decisions without claiming runtime verification. They bring the recorded sample to eight reasoning reviews across the collection, not 63 executed scenarios. The ten authored container scenarios remain evaluation inputs, not a measured success rate.

Local checks also validated the container skill package, parsed its four Bash command blocks with `bash -n`, and checked the example arithmetic. These checks establish package validity, shell syntax, and calculation consistency. They do not establish CLI compatibility with every version, authorization, workload behavior, or performance gains.

## Method sources

- [Agent Skills — specification](https://agentskills.io/specification): format and progressive loading.
- [Anthropic — Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents): task definition, criteria, and trajectory evaluation.
- [Anthropic — Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents): explicit state, incremental delivery, and progress evidence.

The evaluation rules above are an original synthesis for this repository; they do not depend on a specific vendor or runner.
