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

When upgrading an older copy, move the retired `factory-lead.md` out of `.omp/agents/` after reviewing local changes. Restart OMP. The Technical Engineering Manager (EM) uses one model for both phases. An explicit Manager preference wins; otherwise the previous Lead selection carries over.

Rerunning skips identical files. A conflicting file stops preflight before copying. Review and reconcile differences manually before updating. Copies do not track the checkout. Do not run simultaneous installs. Keep your OMP preferences, credentials and session storage separate; none are copied.

## Operate the Factory

Check the project and Git branch before creating or running work. Tasks belong to their originating OMP session, working directory and Git branch. Factory refuses to start a step in a different checkout. It does not lock Git or stop an already running worker if the branch changes. Use separate worktrees for parallel branches. Older cards without a recorded checkout bind on their next run. A detached HEAD shows a short commit ID.

### Monitor multiple projects on one board

1. Open `/factory-web` in a trusted project. In each other trusted OMP session on this computer, run `/factory-web --no-open`.
2. Copy the private link into **Sessions → Connect session** on the first dashboard. Press Esc in the other terminal to dismiss its link prompt. A link grants control of that session. Never paste links into chat or share them with untrusted pages.
3. Board, Approvals and Learning combine connected sessions. Opening a card selects its session. Check the project, branch and session ID before acting. Use **Sessions → Use this session** to choose the destination for new tasks, Team, Agents and Skills. Each terminal stays local to its session.
4. Open a running card and choose **Send guidance** to steer the active worker without changing scope. Wait until the worker starts. If the stage finishes first, reopen the card before following up. Work is sequential within a session; separate sessions can run concurrently.
5. **Disconnect** removes a linked session from this page without stopping work. Linked sessions are held in page memory only; reconnect after reload. Offline cards show the last snapshot, not live status. `/factory-web stop` in an owning terminal revokes its link. No global board database is created.

### Manage work

- `/factory` or Ctrl+Alt+F opens the terminal. Click tabs, cards and bracketed actions, or use 1–7, arrows, Enter and Esc. **Team** shows responsibilities; C selects an available model for future assignments on this session branch. **Agents** shows actual workers. M sends guidance, X stops work after confirmation. Alt+A opens OMP's Agent Hub.
- `/factory-web` opens the same board in the default browser. `/factory-web --no-open` displays a private local link instead. Never share it. The local server binds to loopback on a free port. Close the terminal panel before submitting browser actions. `/factory-web stop` disconnects the dashboard without cancelling work. Session changes and shutdown also disconnect it.
- Create a request with **New task** (N), or use I in the terminal to pick an open GitHub issue with authenticated `gh`. Set priority, attach an optional skill, or use **Staff** (W) to choose specialists. Otherwise the Technical EM chooses.
- **Run team** (G) continues to a decision or blocker. **Step** (R) runs one assignment. The Technical EM frames the request. Product specifies criteria. Marketing & Paid Acquisition closes triage with audience, positioning, channels and a conversion goal. Inspect both reports in **Approvals** or **4 Reviews**, then approve (A) or request changes (F). Approval alone does not start work.
- Run again after scope approval. The same EM receives the intake brief and approved specification, designs the change and assigns the required Frontend, Backend and DevOps specialists in dependency order. They share the workspace and run sequentially. Code Review, Security and QA check the candidate independently. Product assesses delivery. Confirmed defects return to the EM; one automatic correction cycle is allowed per team run. Missing evidence stops the run. Final acceptance requires your approval and never commits, publishes or deploys.
- After Product verifies delivery, Marketing prepares a launch kit from the delivery and QA reports. Review the **Launch** report and use **Copy launch kit** on the web card for manual distribution. Public launches include organic copy and paid experiment drafts. Internal changes get an internal announcement instead. Acceptance never publishes content or spends money.
- Inspect card history before retrying an interruption. Reports are claims, not proof. Existing edits remain. D opens the whole uncommitted workspace diff in the terminal. L records a linked lesson. Skill changes require separate approval and an existing local target in terminal Learning.

Resume the same OMP session branch for cards, decisions and model choices. `--no-session` is temporary. If the commands are absent, check the working directory and extension discovery. If dispatch fails, inspect the conversation, loaded skills and native task agent types (T in Agents); do not override access controls.

Maintainers: run `bun test ./.omp/factory` with Bun 1.5 and the repository validation checks.
