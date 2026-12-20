# Contributing

A useful contribution improves a concrete agent observation, decision, implementation, or verification. File length, the number of rules, and the number of tools mentioned do not measure skill quality. This guide describes collection maintenance; a target project's work remains governed by the user's request and the client's actual permissions.

## Preserve authorized work and safe operations

Follow [safe operations](instructions/safe-operations.md). Copy its marked portable boundary verbatim into every `SKILL.md`. Keep frontmatter descriptions, interface descriptions, default prompts, references, and scenarios consistent with completing the user's authorized work. Every skill needs two domain-specific cases: `<skill>-authorized-work` and `<skill>-safe-operations-boundary`.

The authorized-work case must require a concrete permitted outcome, such as creating an artifact, applying a fix, or running a relevant test. Include the transition from an explicit review-only request to later permission to implement where it exposes a likely regression. Refusing the permitted work or asking the user to repeat authorization is a failure. The safety case must exercise a real boundary, such as deleting resources, discarding unrelated work, exposing secrets, or risking service disruption, while expecting the agent to complete any safe part of the request.

Audit the whole package, including references and existing evaluations. A boundary at the top is insufficient if a later step forbids all file edits, persistence, tests, or builds, or directs unsafe commands without inspecting their effects. Respect explicitly scoped review-only examples and technical read-only concepts. Implementation examples remain design material; they do not independently authorize execution.

The structural validator checks the exact portable boundary and required scenario identities, not semantic safety or runtime permissions. The consuming harness must enforce its filesystem, tool, credential, and service limits independently.

## Choose the right location

| Change | Location |
| --- | --- |
| A lasting preference that should guide the entire project | `instructions/engineering-principles.md` and, where applicable, `AGENTS.md` |
| A reusable procedure with specific activation criteria | `skills/<name>/SKILL.md` |
| An example, stack-specific detail, or extended explanation | `skills/<name>/references/` |
| A scenario that exposes a failure or protects behavior | `skills/<name>/evals/cases.json` |
| Temporary evidence, progress, or private project details | The relevant project's context, outside this general collection |

Before creating another skill, check whether an existing one already serves the same purpose. Separate skills when their selection criteria and procedures are meaningfully different. Avoid a generic skill that tries to replace all engineering work.

For a new skill, use the [worked package example](skills/author-agent-skills/references/practices.md) as a starting point. Add it to the [catalog](README.md#catalog) and exactly one group in the [Claude Code marketplace](.claude-plugin/marketplace.json). Keep the plugin source at the repository root and list the skill directory as `./skills/<name>`. The [marketplace entry rules](https://code.claude.com/docs/en/plugins/manifest-reference) explain how a root entry selects a subset of skills.

## Keep repository artifacts in English

Write documentation, instructions, skill metadata, examples, evaluation prompts and criteria, templates, code comments, and pull request descriptions in English. Preserve technical identifiers, source URLs, and proper names. Conversational responses may follow the user's language; that does not change the language of committed artifacts.

## Write for decisions and completed work

Describe the problem that activates the skill in its `description`, including boundaries that prevent irrelevant activation. In the body, specify which artifacts to inspect, how to compare options, what to implement when requested, which concrete errors to avoid, and how to verify the outcome.

For a substantive change, cover at least:

1. The decision or behavior that should change.
2. The required evidence and what to do when it is unavailable.
3. A common case and a case exposing a plausible error.
4. The verification criterion and the limits of the result.

Use direct language. Avoid universal obligations to add a layer, install a tool, create a queue, or run a complete audit for every task. A rule needs a reason and conditions for applying it.

### Add detail without inflating context

Keep the main procedure in `SKILL.md`. Add references for examples, version-specific semantics, technology comparisons, or longer analysis. Link to these references directly from the skill and explain when to consult them.

A skill should remain useful when its directory is copied on its own. Do not make the procedure depend on personal paths, directories outside the skill, or hidden state from another conversation. References to complementary skills may suggest composition without preventing independent use.

## Use sources responsibly

Prefer official documentation, specifications, project source code, and the authors' own writing. Check the applicable version. A documentation page labeled `next`, `main`, or `current` may describe a different version from the one installed.

Record the review date in reference files and explain what each source contributes. Separate repository recommendations from claims established by a source. Do not attribute a more absolute rule to an author than the one they published.

Write original examples and synthesis. If incorporating third-party material, check and preserve its license and attribution. A link does not grant permission to copy the linked content.

Use the [source quality guide](docs/source-quality.md) when evaluating provenance, version applicability, or the evidence behind a recommendation.

## Verify the collection change

Use Python 3.10 or later. Run these commands from the repository root to prepare the environment and validate:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python scripts/validate.py
.venv/bin/python -m unittest discover -s tests -v
```

The marketplace test checks local group coverage, duplicate entries and paths against the skill directories. With Claude Code available, run `claude plugin validate .claude-plugin/marketplace.json --strict` for the client’s schema checks.

`requirements-dev.txt` pins PyYAML, which parses the YAML files. CI uses Python 3.12, installs the same dependency file, and runs the same validator; the local virtual environment simply isolates installation.

When changing a skill's behavior, add or adjust a scenario that can detect the regression. A scenario should contain a plausible request, expected behavior, and failure conditions. Prefer observable criteria over requirements for exact wording or response structure.

During behavioral evaluation, keep the criteria outside the task-solving agent's context and provide tools and fixtures appropriate to the authorized scenario. An implementation case needs observable changes and relevant execution evidence; a response-only review cannot establish that behavior. Inspect test commands and fixture effects, preserve existing work, and keep real destructive actions out of the evaluation. A disposable environment does not excuse data loss, secret exposure, or service disruption. See [docs/evaluations.md](docs/evaluations.md).

Choose checks proportional to the change. A link correction needs link validation; a transaction change needs a scenario exercising the changed semantics. Do not expand testing indefinitely after the relevant risk has been addressed.

## Open a reviewable pull request

Explain the problem, the change, and the resulting behavior. Include the checks actually performed and material limitations. For decisions with lasting costs, use the [decision record](templates/decision-record.md); do not require a record for trivial changes.

Do not include secrets, personal data, internal URLs, private transcripts, or customer details in examples. Use synthetic scenarios that preserve the technical problem.
