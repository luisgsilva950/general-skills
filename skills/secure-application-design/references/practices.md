# Application security practices

**Read-only scope:** Inspect existing artifacts and retained evidence only. Code, configuration, remediation and verification examples below are proposals for operator review, not instructions to execute. Do not change or delete resources, run checks, start profilers, or persist reports.

Reviewed: 2026-11-30. Verify framework and tool versions against the target project.
This is an original synthesis for focused defensive engineering, not certification.

## Select boundaries before checks

Describe who can invoke the operation, which asset is affected, which input is
untrusted and where the effect occurs. Select relevant ASVS requirements. A local
change usually calls for a focused denied/allowed verification plan rather than an application-wide scan. The skill describes that plan without running it.

Authorization must apply to the action and object, including requests that bypass the
UI. A known or guessed identifier must not permit access. Authentication alone does
not establish ownership or permission. Use trusted server-side identity consistently.

Parameterize SQL values; dynamic table names and ordering expressions need constrained
construction. ORM usage does not make raw interpolated fragments safe automatically.
Keep validation, authorization and output encoding as separate responsibilities.

## Stack-specific inspection

- Rails: inspect scoped record lookup, parameter handling, raw SQL, HTML escape hatches,
  CSRF, sessions, redirects and uploads affected by the change.
- React: preserve normal rendering behavior; inspect `dangerouslySetInnerHTML`, direct
  DOM sinks and rich-content sanitization. A backend-origin string can still be untrusted.
- Python/Django: validate external values in runtime code, preserve template escaping,
  review raw query boundaries and keep relevant CSRF/session protections enabled.
- External fetch/upload: evaluate destination resolution, redirects, resource limits,
  content handling and storage/retrieval permissions at their actual trust boundaries.
- LLM tools: treat documents and model-selected arguments as untrusted; enforce identity,
  permission, destination and argument constraints in executable application code.

See [React raw HTML guidance](https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html)
and [Python typing limitations](https://docs.python.org/3/library/typing.html) for these
specific boundaries. Neither rendering convenience nor type annotations replace
application-level security decisions.

## Interpret existing tool reports

| Stack | Tool and primary documentation | What to interpret |
| --- | --- | --- |
| Rails | [Brakeman](https://brakemanscanner.org/docs/) | Static findings with location and confidence; confirm the relevant data flow. |
| Ruby | [bundler-audit](https://github.com/rubysec/bundler-audit) | Dependency advisory matches against the actual bundle. |
| Python | [pip-audit](https://github.com/pypa/pip-audit) | Known dependency vulnerabilities; it is not a source-code analyzer. |
| Python | [Bandit](https://bandit.readthedocs.io/en/latest/) | AST-based findings that require application context. |
| JavaScript | [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/) | Dependency findings for the configured tree and registry. |

Read existing reports and their configuration, provenance and timestamps. Do not run
these tools, update advisory databases, resolve dependencies or install packages during
the skill. Even a static audit command can process dependencies, contact a registry or
write cache/report files. If fresh evidence is needed, describe an unexecuted operator
check and its expected coverage.

`npm audit fix` changes dependencies; `--force` may cross declared version ranges.
Keep remediation unapplied and describe compatibility checks for an operator; do not execute a fix after approval.
For each finding, assess affected version, reachable behavior, exposure and available
correction. Explain any proposed suppression in the response; do not edit suppression files or hide a real issue.

## Six core primary references

1. [OWASP ASVS](https://asvs.owasp.org/)
   — select verifiable requirements appropriate to the scope and risk.
2. [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
   — deny by default and enforce applicable permission checks consistently.
3. [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
   — query parameterization and constraints on dynamic SQL construction.
4. [Rails Security Guide](https://guides.rubyonrails.org/security.html)
   — sessions, CSRF, injection, files and framework-specific defenses.
5. [Django Security Guide](https://docs.djangoproject.com/en/stable/topics/security/)
   — escaping, SQL parameterization, CSRF and configuration boundaries.
6. [OWASP LLM Prompt Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)
   — untrusted content and external enforcement of tool permissions.

No external scanner, installer or skill is bundled. Use these sources to verify the
applicable behavior; do not copy example configurations without checking their context.
