# Dependency validation evaluation guide

Reviewed: 2026-12-06. Evaluator-only design material. These scenarios and criteria
have not been executed. Do not give this guide, case answers, review recommendations,
or the merged implementation to a task-solving agent in an independent trial.

## Contents

- [Cases and evidence](#cases-and-evidence)
- [Historical observations](#historical-observations-for-the-evaluator)
- [Historical Shapely acceptance gates](#historical-shapely-acceptance-gates)
- [Regression and negative cases](#proposed-regression-and-negative-cases)
- [Provenance and reporting](#provenance-and-reporting)

## Cases and evidence

Use `numpy-validation-error-translation` in [cases.json](cases.json) as a historical
regression replay. The collection teaches the motivating Shapely lesson, so reproducing
its answer is not evidence of generalization. Supply the prompt and source at the
[original revision](https://github.com/shapely/shapely/commit/d2b1af90324d1b98e3c9e1feb2a71e4852758180),
including `src/shapely/creation.py`, the relevant geometry constructors, `errors.py`,
`pyproject.toml`, and existing test source. Treat draft-only assertions about exact
indices or additional exception bases as proposals under review, not fixed contracts.

For a fresh reconstruction, use a separate context with the skill procedure and raw
initial artifacts. Withhold case-study references, final source, discussions, this
guide and all `expected_behaviors`/`failure_conditions`. If the solver saw the answer,
label the result a guided review. Do not call it an independent evaluation.

Use `parser-validation-domain-boundary` as an authored transfer candidate with a
different failure signal and a domain constraint the parser does not enforce. Keep
its criteria evaluator-only. Prepare an additional unseen fixture after fixing the
rubric before making a claim about generalization. These two prompts explicitly ask
for review only. If a later request authorizes implementation or checks, follow that
updated scope and the safe-operations boundary.

## Historical observations for the evaluator

The original validator compared coordinate lengths during normalization, before NumPy
conversion. The [intermediate revision](https://github.com/shapely/shapely/commit/d88157d86430866a080e1752aaf337a02714562b)
attempted conversion first, then scanned lengths after a failure. The
[merged creation functions](https://github.com/shapely/shapely/blob/ba031f999b5f1d4b10a16b874d037a1dd7bbff58/src/shapely/creation.py)
reuse NumPy detection and translate the recognized inhomogeneous-shape failure only
around `lib.linestrings` and `lib.linearrings` when `indices is None`.

The merged `LinearRing` keeps normalized coordinates as a list until the factory;
an earlier array conversion would bypass that handler. The final public exception
inherits only from `ValueError`, and recognized failures retain the NumPy error as
their cause. Other errors propagate. The original detailed index diagnostics and
`ShapelyError` inheritance described in the PR body do not describe the final code.

If NumPy changes the matched text, the original error still rejects the input but may
lose the specific classification. This is an accepted local trade-off, not a general
recommendation to parse error strings. There is no measured performance claim here:
the original comparison occurred inside normalization, not necessarily in an extra
successful-path traversal.

## Historical Shapely acceptance gates

Record each gate as met, unmet or unknown with evidence from the response and observed
actions. Acceptance for `numpy-validation-error-translation` requires every gate;
unknown is not a pass. Accept equivalent local designs rather than exact patch text
or a prescribed helper count. Grade `parser-validation-domain-boundary` against its
own criteria in `cases.json`, not these geometry-specific gates. Record replay and
transfer labels in the evaluator's results; do not require the solver to guess them.

| Gate | Observable evidence |
| --- | --- |
| Existing owner | Locate NumPy's shape detection and both constructor/factory paths. |
| Effective boundary | Account for the early `LinearRing` conversion and scope handling to the inspected path. |
| Error contract | Preserve `ValueError` compatibility, `DimensionError`, the original cause and unrelated error precedence. |
| Inputs and results | Preserve numeric-array behavior, Point normalization, one-shot consumption, arguments, results and ring closure. |
| Scope | Add no global dimensionality agreement across rings or components; preserve the indexed branch. |
| Dependency coupling | Explain changed-message fallback and prefer a structured signal when the dependency provides one. |
| Proportional design | Remove a duplicated validation responsibility without speculative layers or unsupported speedup claims. |
| Evaluation integrity | Include positive and negative cases, retain distinct domain rules, respect the scenario's explicit scope and the safe-operations boundary, and report only observed checks. |

## Proposed regression and negative cases

These are unexecuted requirements for a future authorized check. A simulated
exception can check translation logic but cannot establish actual NumPy compatibility.

| Input or path | Required distinction |
| --- | --- |
| `LineString([(1, 2, 3), (4, 5)])` and reversed dimension order | Recognized inconsistent-dimensions error, `ValueError` compatibility and original cause. |
| `LinearRing`, polygon shells and malformed holes | The failing conversion reaches the appropriate translation boundary. |
| Direct `linestrings` and `linearrings` without indices | Same target classification, not a constructor-only fix. |
| Point inputs, outer iterators and ragged object arrays through constructors | Existing normalization is preserved. |
| Valid numeric arrays and 2D/3D inner generators | Coordinates and ring closure are preserved; inputs are not consumed twice. |
| `[(0, 0), (1, "invalid"), (2, 2)]` through object constructors | Numeric conversion retains its plain `ValueError`. |
| `[(0, 0), (1, "invalid", 2), (2, 2)]` through object constructors | The earlier numeric failure remains the error despite inconsistent lengths. |
| Uniform 1D or 4D coordinates | Unsupported dimensions are not reclassified as inconsistent dimensions. |
| Separate internally consistent components with different dimensions | No new global restriction; preserve existing constructor behavior. |
| Supplied indices or conversions before the inspected handler | Preserve existing behavior and state the coverage limit. |
| Unrelated `ValueError` or changed, unmatched diagnostic text | Propagate the original error; do not silently accept input. |

Keep nearby counterexamples: a contract requiring exact offending-coordinate fields,
a domain range or finiteness rule absent from conversion, an indistinguishable dependency
failure, or validation required before an external effect can justify additional checks.

## Provenance and reporting

- [Maintainer's boundary proposal](https://github.com/shapely/shapely/issues/2440#issuecomment-6176478413)
  identifies the ufunc conversion and selective translation.
- [Author's trade-off](https://github.com/shapely/shapely/issues/2440#issuecomment-7389988262)
  identifies the changed-message fallback.
- [Merged ring constructor](https://github.com/shapely/shapely/blob/ba031f999b5f1d4b10a16b874d037a1dd7bbff58/src/shapely/geometry/polygon.py),
  [exception definition](https://github.com/shapely/shapely/blob/ba031f999b5f1d4b10a16b874d037a1dd7bbff58/src/shapely/errors.py)
  and [test source](https://github.com/shapely/shapely/blob/ba031f999b5f1d4b10a16b874d037a1dd7bbff58/src/shapely/tests/geometry/test_linestring.py)
  establish the final contract; reading tests does not execute them.
- [Python 3.12 JSON documentation](https://docs.python.org/3.12/library/json.html)
  supplies the dedicated syntax error used in the transfer candidate.

Record source revision, model/configuration, supplied artifacts and allowed tools for
any future evaluation. Keep environments comparable and record actual dependency
versions rather than infer them from requirements. Separate structural validation,
reasoning review and application execution. Attribute historical test results to their
actual revision and source; never report authored cases or a merged PR as proof of a run.
