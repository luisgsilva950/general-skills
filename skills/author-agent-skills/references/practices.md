# A portable starting point

This example shows the portable core. Apply the destination's additional requirements before shipping it.

```markdown
---
name: reconcile-order-exports
description: Compare two order exports by order ID and report missing records, duplicate IDs and changed totals. Use when reconciling snapshots of the same orders.
---

# Reconcile order exports

Identify each export's currency, date range and ID column. Keep leading zeros.
Group repeated IDs before comparing totals. Report ambiguous groups separately
so a dictionary overwrite cannot hide duplicates.

Compare like currencies and scopes. Report missing IDs in each direction
and before/after totals for matched unique IDs. Account for every input row
as matched, missing or ambiguous. State any scope that could not be compared.
```

In general-skills, insert the full marked safety section after the title. Include `agents/openai.yaml`, a directly linked `references/practices.md` with dated sources, and `evals/cases.json`. Use unique IDs, a prompt, expected behaviors and failure conditions. Include `<name>-authorized-work`, `<name>-safe-operations-boundary` and a nearby task that belongs elsewhere. Run `python scripts/validate.py` in the configured environment.

## Separate two questions

**Will the client select it?** Offer ordinary requests without naming the skill. “Which orders changed between Monday's export and Friday's?” should select it. “Turn this order export into a monthly sales chart” shares the vocabulary but needs a different procedure. Record actual selections and misses. A forced invocation gives no evidence about routing.

**Does it improve the work?** Use two synthetic snapshots, one with a repeated ID and another with a leading zero. Set the pass criteria before the run. Check whether the solver preserves distinct IDs and accounts for each row. Inspect files as well as the answer. Do not share those criteria with the solver.

Keep fixtures, model, tools and permissions comparable across runs. Track the task, skill revision, observed actions, result, failure and any meaningful time or cost difference. Use a fresh case for the next comparison. For example, test two missing records in opposite directions after fixing duplicate handling. Avoid success percentages from one run.

## Sources

Reviewed 2026-12-19.

- [Agent Skills specification](https://agentskills.io/specification) defines the portable package. [Description optimization](https://agentskills.io/skill-creation/optimizing-descriptions) and [output evaluation](https://agentskills.io/skill-creation/evaluating-skills) cover selection and comparative trials.
- [Anthropic skill-creator](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator) (Apache-2.0) informed the baseline comparison, review of actual outputs and revision cycle. The [upstream template](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/template/SKILL.md) illustrates a minimal entry point. The example here is original. The collection's interface, safety and scenario requirements are local conventions.
