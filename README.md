# general-skills

Practical engineering skills and instructions for building software with clarity, sound fundamentals, and few components. The goal is to help an agent inspect evidence, make concrete decisions, complete authorized changes, verify results, and explain reusable lessons.

**Skills complete authorized work, including file creation, edits, tests, and builds. They must never delete files or resources, discard existing work, or risk data loss, secret exposure, or service disruption.** An explicit review-only request remains limited to review until the user changes that scope; later permission to implement does not require another approval. See the [safe operations policy](instructions/safe-operations.md) for the complete boundary and the client's permission responsibilities.

**Core philosophy: prefer straightforward code and some duplication over the wrong abstraction. Create abstractions when their present purpose is clear, their interface makes sense, and they reduce the cost of understanding or changing the system.**

This collection favors conventions, integrated systems, objects with coherent responsibilities, and decisions proportional to the problem. Rails with Active* and Solid* components is the initial preference for applications that fit that stack; each component must serve a need. Requirements, environment, and explicit project decisions remain decisive.

## Start here

1. Read the [safe operations policy](instructions/safe-operations.md) and [engineering principles](instructions/engineering-principles.md). Configure the consuming harness's permissions for the intended work.
2. [Install the skills](#install-the-skills) in your harness or read them directly from the catalog. The [usage guide](docs/usage.md) explains composition and portability limits.
3. To start a project, begin with [start-simple-project](skills/start-simple-project/SKILL.md). For implementation, review, or refactoring, combine the stack's skill with [write-simple-code](skills/write-simple-code/SKILL.md).
4. When contributing, follow [CONTRIBUTING.md](CONTRIBUTING.md) and [validate the collection](#validate-the-collection).

All repository artifacts are written in English, including skill instructions, interface metadata, examples, evaluation scenarios, documentation, and templates. Conversational responses may follow the user's language.

## Install the skills

### Claude Code marketplace

Install just the groups you need from the [marketplace](.claude-plugin/marketplace.json).
For example, run these commands in a terminal to get the four engineering workflows.

```bash
claude plugin marketplace add luisgsilva950/general-skills
claude plugin install engineering-workflows@general-skills
```

Start a new Claude Code session or run `/reload-plugins`. Try
`/engineering-workflows:test-web-app` with a local app and a concrete interaction to check.
For another group, substitute its plugin name in the install command.

| Plugin | Catalog |
| --- | --- |
| `engineering-workflows` | [Skill authoring, MCP, browser tests and technical documentation](#engineering-workflows) |
| `code-and-reasoning` | [Code, investigation, decisions and learning](#code-and-reasoning) |
| `architecture-and-operations` | [Architecture, product, security and operations](#architecture-product-security-and-operations) |
| `technology-skills` | [Languages, frameworks and databases](#technologies) |

Choose one installation method per client to avoid duplicate entries. Marketplace plugins
use Claude Code's [plugin management commands](https://code.claude.com/docs/en/plugins/install).
The checkout instructions below apply to the local installer.

### Local checkout

Run these setup commands when installation is part of the authorized task.
The [installer](scripts/install-skills.py) uses Python 3.10+ and has no
third-party Python dependencies. If you already have the repository, use that checkout.

```bash
git clone https://github.com/luisgsilva950/general-skills.git
cd general-skills
```

### Oh My Pi (OMP)

Use the `omp` target to register the checkout as a user plugin in the active OMP
profile. OMP must already be installed and available on `PATH`.
An existing registration linked to this checkout is left unchanged. Conflicting
plugin paths or registrations reported by OMP, including orphaned registrations,
stop installation. Run OMP plugin changes serially: the preflight check and
OMP's link operation are not atomic.

```bash
python3 scripts/install-skills.py omp
omp skill list
```

With `--dry-run`, the installer runs `omp plugin doctor --json` without
calling `omp plugin link`.

OMP registers a user plugin and discovers all `skills/*/SKILL.md` entries. In
a session, try `/skill:interactive-lesson`.

### Codex, Claude Code, and other clients

Choose a target for your local client. The shared install serves all clients
listed in its row.

| Installer target | Destination | Clients |
| --- | --- | --- |
| `shared`, `codex`, `cursor`, `gemini`, `opencode`, `copilot-cli` | `~/.agents/skills` | [Codex](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills), [Cursor](https://cursor.com/docs/skills), [Gemini CLI](https://geminicli.com/docs/cli/skills/#discovery-tiers), [OpenCode](https://opencode.ai/docs/skills/#discovery), [GitHub Copilot CLI](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills) |
| `claude` | `~/.claude/skills` | [Claude Code](https://code.claude.com/docs/en/skills#choose-where-skills-load) |
| `vscode` | `~/.copilot/skills` | [VS Code with Copilot](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference#_skill-locations) |

```bash
python3 scripts/install-skills.py codex
python3 scripts/install-skills.py claude
python3 scripts/install-skills.py --dest "/path/to/your/harness/skills"
```

Add `--dry-run` to preview the installation. Directory-based targets link each
complete skill by default; use `--copy` if your client or system cannot follow
symlinks. The installer reports each addition and keeps existing skill entries,
including broken symlinks, without merging their contents. A failed copy can
leave a partial new directory, which a rerun also preserves. Use `py -3`
instead of `python3` on Windows if needed.

Start a new session and try `$interactive-lesson` in Codex or
`/interactive-lesson` in Claude Code. For other clients, use their skill picker
or ask explicitly for `interactive-lesson`.

Update the checkout with `git pull --ff-only` on the branch containing the
changes you want to use. Linked skills follow that checkout; a change on another
branch does not update them. Keep the checkout at the same path and rerun the
installer to add newly available skills. Copied skills must be reviewed and
updated manually: the installer preserves existing entries and does not force
overwrite them. Update any separately adopted project instructions that still
contain the former blanket read-only rule, then start a new session so the client
loads the revised instructions. These commands configure local discovery, not
cloud sessions or tool permissions. The host must still enforce its actual
access limits under the [safe operations policy](instructions/safe-operations.md).

### Validate the collection

Use these commands for collection maintenance or CI. Skills working on another
project should use that project's relevant verification commands.

Use Python 3.10 or later. The only development dependency is the YAML parser listed in [requirements-dev.txt](requirements-dev.txt):

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python scripts/validate.py
.venv/bin/python -m unittest discover -s tests -v
```

The validator checks file and scenario structure, the exact portable safe-operations boundary, and two required scenarios per skill: `<skill>-authorized-work` and `<skill>-safe-operations-boundary`. The tests cover the validator, installer and marketplace inventory. These checks do not enforce tool permissions, run model evaluations, or prove application behavior.

## Catalog

### Engineering workflows

| Skill | When to use it | Expected outcome |
| --- | --- | --- |
| [author-agent-skills](skills/author-agent-skills/SKILL.md) | Create a skill, fix activation or evaluate a revision | A portable package with separate checks for selection and task performance |
| [build-mcp-server](skills/build-mcp-server/SKILL.md) | Expose an operation as a Model Context Protocol tool | A scoped tool contract verified through discovery and invocation |
| [test-web-app](skills/test-web-app/SKILL.md) | Reproduce a browser bug or stabilize a test | A repeatable check of the user-visible result and relevant persistence or timing behavior |
| [write-technical-docs](skills/write-technical-docs/SKILL.md) | Write an RFC, decision record, specification or runbook | A document checked against a reader's actual decision or task |

### Code and reasoning

| Skill | When to use it | Expected outcome |
| --- | --- | --- |
| [write-simple-code](skills/write-simple-code/SKILL.md) | Implementation, review, refactoring, OOP, and abstraction decisions | Readable code, explicit responsibilities, and abstractions justified by the current problem |
| [investigate-causality](skills/investigate-causality/SKILL.md) | Bugs, regressions, slowness, or unexpected behavior | Hypotheses tested against evidence, safe discriminating checks, and a verified fix when requested |
| [design-contracts-and-invariants](skills/design-contracts-and-invariants/SKILL.md) | APIs, components, state, integrations, and concurrency | Contracts with defined ownership, invariants, errors, and compatibility behavior |
| [compare-technical-options](skills/compare-technical-options/SKILL.md) | Choosing an architecture, library, protocol, or new component | A decision explained through requirements, operating cost, and relevant evidence |
| [learn-from-engineering-work](skills/learn-from-engineering-work/SKILL.md) | Learning a topic or turning corrections into reusable knowledge | Verifiable lessons with scope, sources, and conditions for revision, saved in the appropriate place when requested |
| [interactive-lesson](skills/interactive-lesson/SKILL.md) | Adaptive tutoring or creating interactive slides, simulations, and HTML lessons | Guided practice with feedback in chat, or a completed lesson artifact when requested |

### Architecture, product, security, and operations

| Skill | When to use it | Expected outcome |
| --- | --- | --- |
| [start-simple-project](skills/start-simple-project/SKILL.md) | Starting a new project, an MVP, or smaller initial infrastructure | The smallest sufficient stack and a working first feature when implementation is requested |
| [design-transactions](skills/design-transactions/SKILL.md) | Atomicity, isolation, locks, and effects after commit | The actual transaction boundary and an explicit failure and concurrency strategy |
| [design-queues-and-jobs](skills/design-queues-and-jobs/SKILL.md) | Jobs, queues, retries, duplicates, and recovery | Delivery and processing contracts, proportionate technology, and recoverable operations |
| [secure-application-design](skills/secure-application-design/SKILL.md) | Authentication, authorization, untrusted input, and tool integration | Evidence-based findings, authorized control changes, and relevant verification with explicit limits |
| [design-system-development](skills/design-system-development/SKILL.md) | Tokens, components, states, accessibility, and visual consistency | An original visual system, implemented components when requested, and relevant visual and accessibility checks |
| [design-interactive-html](skills/design-interactive-html/SKILL.md) | Standalone explainers, rendered diagrams, interactive charts, linked highlights, optional video, and scene navigation | A focused storyboard, visual review, or completed HTML artifact with appropriate checks |
| [troubleshoot-container-workloads](skills/troubleshoot-container-workloads/SKILL.md) | Docker or Kubernetes failures, resource pressure, and application optimization using metrics | Evidence-based diagnosis, safe authorized remediation, and clear limits on unverified workload behavior |

### Technologies

| Skill | Focus |
| --- | --- |
| [rails-engineering](skills/rails-engineering/SKILL.md) | Active Record, queries, constraints, transactions, migrations, callbacks, and jobs |
| [ruby-engineering](skills/ruby-engineering/SKILL.md) | Method contracts, mutation, errors, resources, gems, and concurrency |
| [react-engineering](skills/react-engineering/SKILL.md) | State, effects, requests, composition, rendering, and measured performance |
| [postgres-engineering](skills/postgres-engineering/SKILL.md) | SQL, plans, indexes, locks, isolation, migrations, and connections |
| [python-engineering](skills/python-engineering/SKILL.md) | Environments, packages, imports, types, resources, and asynchronous code |
| [langchain-engineering](skills/langchain-engineering/SKILL.md) | LangChain/LangGraph, tools, state, persistence, interruptions, and replay |
| [ruby-llm-engineering](skills/ruby-llm-engineering/SKILL.md) | RubyLLM, providers, tools, streaming, context, persistence, and evaluation |

## What each skill contains

| Path | Purpose |
| --- | --- |
| `skills/<name>/SKILL.md` | Activation criteria, a self-contained safe-operations boundary, and the main procedure |
| `skills/<name>/references/` | Details, examples, tradeoffs, and sources to read as needed |
| `skills/<name>/evals/cases.json` | Scenarios with expected behavior and failure conditions |
| `skills/<name>/agents/openai.yaml` | Optional metadata for clients that recognize this format |

The core follows the [Agent Skills](https://agentskills.io/specification) format. Discovery and activation depend on the client. Cloning this repository does not automatically install every skill, and evaluation files do not execute model tests on their own.

## Instructions and harness

| Path | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Guidance for agents working in this repository |
| [instructions/safe-operations.md](instructions/safe-operations.md) | Authorized work, the portable safety boundary, and host permission responsibilities |
| [instructions/engineering-principles.md](instructions/engineering-principles.md) | Reusable principles for code, architecture, and verification |
| [docs/usage.md](docs/usage.md) | How to adopt and combine skills without loading the entire collection |
| [docs/harness.md](docs/harness.md) | How to organize context, permissions, tools, progress, and learning |
| [docs/evaluations.md](docs/evaluations.md) | How to distinguish structural validation from behavioral evaluation |
| [templates/decision-record.md](templates/decision-record.md) | A short record for decisions worth preserving |
| [templates/learning-note.md](templates/learning-note.md) | A lesson recorded with evidence and scope |
| [scripts/validate.py](scripts/validate.py) | Local validation of the collection's structure and files |

The proposed harness starts with clear instructions, project context, tools scoped to the requested work, and meaningful verification. Persisted notes and automation require authorization for those actions. Delegated agents retain the same scope and permission limits. Using this collection does not require building an agent framework.

## References and maintenance

The [Anthropic skills collection](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0) informed the engineering workflows, the design critique and the marketplace grouping. Each workflow links its sources and explains local choices. The [skill authoring example](skills/author-agent-skills/references/practices.md) shows how to start a package and test its activation.

Each skill links to the sources supporting its guidance. Version-dependent APIs must be checked against the project and matching documentation. Design references are material for analysis; they are not complete official specifications for every product mentioned.

The [source quality guide](docs/source-quality.md) explains source provenance, version applicability, original synthesis, and the separation between authoring and evaluation evidence.

The simplicity philosophy combines this repository's preferences with ideas from [Sandi Metz](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction) and [DHH's Rails Doctrine](https://rubyonrails.org/doctrine). The authors are not treated as one doctrine. The reasoning is explained in the [principles](instructions/engineering-principles.md) and the [write-simple-code](skills/write-simple-code/SKILL.md) skill.

Scenarios and checks should evolve with real failures and new requirements. A documentation review or a successful result in one scenario provides limited evidence; it is not a universal guarantee of correctness.
