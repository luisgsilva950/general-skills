# OMP Software Factory

## Install in a project

Use Oh My Pi 19.8.14, a configured chat model with the native `task` tool, and Python 3.10+ for installation. From a trusted checkout containing this directory:

```sh
python3 .omp/install.py /path/to/project --dry-run
python3 .omp/install.py /path/to/project
cd /path/to/project
omp
```

Use an existing project directory. The installer copies the terminal extension, web assets, nine agent profiles and reusable skills into that project's `.omp/` only. No global plugin, npm install, build, database or running service is required. Review these files before loading them: extensions execute inside OMP. Start OMP from the project root with normal project discovery enabled. In the source checkout itself use `omp --skill ./skills`.

Rerunning skips identical files. A conflicting file stops preflight before copying. Review and reconcile differences manually before updating. Copies do not track the checkout. Do not run simultaneous installs. Keep your OMP preferences, credentials and session storage separate; none are copied.

## Operate the Factory

Check the project and Git branch before creating or running work. The dashboard shows the current checkout, the card's creation context and where its latest step started. Changing branches does not move or isolate work: subsequent steps use the current checkout. A warning in the card flags differences; older cards without recorded context show “Not recorded”. A detached HEAD shows a short commit ID.

- `/factory` or Ctrl+Alt+F opens the terminal. Click tabs, cards and bracketed actions, or use 1–7, arrows, Enter and Esc. **Team** shows responsibilities; C selects an available model for future assignments on this session branch. **Agents** shows actual workers. M sends guidance, X stops work after confirmation. Alt+A opens OMP's Agent Hub.
- `/factory-web` opens the same board in the default browser. `/factory-web --no-open` displays a private local link instead. Never share it. The local server binds to loopback on a free port. Close the terminal panel before submitting browser actions. `/factory-web stop` disconnects the dashboard without cancelling work. Session changes and shutdown also disconnect it.
- Create a request with **New task** (N), or use I in the terminal to pick an open GitHub issue with authenticated `gh`. Set priority, attach an optional skill, or use **Staff** (W) to choose specialists. Otherwise the Tech Lead chooses.
- **Run team** (G) continues to a decision or blocker. **Step** (R) runs one assignment. The Engineering Manager frames the request. Product specifies criteria. Open **Approvals** in the browser or **4 Reviews** in the terminal, inspect the evidence, then approve (A) or request changes (F). Approval alone does not start work.
- Run again after scope approval. The Tech Lead assigns the required Frontend, Backend and DevOps specialists in dependency order. They share the workspace and run sequentially. Code Review, Security and QA check the candidate independently. Product assesses delivery. Confirmed defects return to the Tech Lead; one automatic correction cycle is allowed per team run. Missing evidence stops the run. Final acceptance requires your approval and never commits, publishes or deploys.
- Inspect card history before retrying an interruption. Reports are claims, not proof. Existing edits remain. D opens the whole uncommitted workspace diff in the terminal. L records a linked lesson. Skill changes require separate approval and an existing local target in terminal Learning.

Resume the same OMP session branch for cards, decisions and model choices. `--no-session` is temporary. If the commands are absent, check the working directory and extension discovery. If dispatch fails, inspect the conversation, loaded skills and native task agent types (T in Agents); do not override access controls.

Maintainers: run `bun test ./.omp/factory` with Bun 1.5 and the repository validation checks.
