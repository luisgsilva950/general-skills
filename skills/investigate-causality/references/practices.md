# Investigation practices

Use these designs, code snippets and verification procedures as explanatory material. Adapt relevant patterns to the authorized task and verify the resulting changes under the safe operations boundary in `SKILL.md`. Examples do not grant permission, and explicitly requested review-only work remains review-only until the user changes that scope.

Reviewed 2026-11-30. Original synthesis, not a redistributed upstream skill.

Record each important claim with source or command, environment, observed result and limit. Avoid collecting unnecessary sensitive data.

A failure appearing after a release establishes temporal association. Compare execution, configuration, workload and dependencies. A successful rollback may support a release association without explaining the full mechanism.

If most latency precedes SQL execution, investigate pool acquisition and other waits before prescribing an index. If an agent says an operation is unsupported, inspect exposed schemas, availability, instructions and tool results; absence of that exact sentence in code proves neither impossibility nor hallucination.

## Sources

- [Google SRE: Effective Troubleshooting](https://sre.google/sre-book/effective-troubleshooting/): hypotheses, system understanding and misleading correlation.
- [AWS: Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/): resource waits and ambiguous outcomes.
- [obra/superpowers systematic-debugging](https://github.com/obra/superpowers/blob/main/skills/systematic-debugging/SKILL.md): workflow inspiration; repository declares MIT. No copied workflow, mandatory global activation or arbitrary stop thresholds.
- [Anthropic: Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents): observable outcomes and calibrated checks.

Use documentation matching the actual runtime version for concrete API claims.
