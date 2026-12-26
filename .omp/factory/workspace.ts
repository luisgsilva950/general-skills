import { basename } from 'node:path';
import { execFile } from 'node:child_process';
import { lstat, realpath } from 'node:fs/promises';
import { promisify } from 'node:util';

const git = promisify(execFile);

export interface Workspace {
  project: string;
  directory: string;
  branch: string;
}

export async function workspace(directory: string): Promise<Workspace> {
  const project = basename(directory) || directory;
  const read = async (...args: string[]) => (await git('git', args, { cwd: directory, timeout: 1500 })).stdout.trimEnd();
  try {
    // A symbolic HEAD exists even before the first commit. Strip only the heads prefix.
    const ref = await read('symbolic-ref', '--quiet', 'HEAD');
    return { project, directory, branch: ref.replace(/^refs\/heads\//, '') };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { project, directory, branch: 'Git unavailable' };
    const commit = await read('rev-parse', '--short', 'HEAD').catch(() => '');
    return { project, directory, branch: commit ? `Detached HEAD · ${commit}` : 'No Git branch' };
  }
}

export function assertWorkspace(bound: Workspace | undefined, current: Workspace) {
  if (bound && (bound.directory !== current.directory || bound.branch !== current.branch)) {
    throw new Error(`Task belongs to ${bound.directory} · ${bound.branch}. Return to that checkout before continuing.`);
  }
}

export function locationLabel(context: Workspace) {
  return `${context.project} · ${context.branch}`;
}

export interface TaskWorktree extends Workspace {
  key: string;
  base: string;
  provisioning?: true;
}

async function checkout(directory: string) {
  const { stdout } = await git('git', [
    'rev-parse', '--path-format=absolute', '--show-toplevel', '--git-common-dir', 'HEAD', '--abbrev-ref', 'HEAD',
  ], { cwd: directory, timeout: 5000 });
  const [root, common, head, branch] = stdout.trimEnd().split('\n');
  if (root !== await realpath(directory) || !common || !branch || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(head)) {
    throw new Error('Open Factory at the root of a Git checkout with a commit.');
  }
  return { root, common, head, branch };
}

function taskLocation(root: string, key: string, base: string): TaskWorktree {
  if (!/^[1-9]\d*-[a-f0-9]{12}$/.test(key)) throw new Error('Invalid Factory worktree key.');
  return { project: basename(root), directory: `${root}-factory-${key}`, branch: `factory/${key}`, key, base };
}

export async function reserveWorktree(origin: Workspace, id: number): Promise<TaskWorktree> {
  const source = await checkout(origin.directory).catch(() => {
    throw new Error('Factory tasks need Git and a project root with a committed HEAD.');
  });
  assertWorkspace(origin, await workspace(origin.directory));
  return { ...taskLocation(source.root, `${id}-${crypto.randomUUID().slice(-12)}`, source.head), provisioning: true };
}

function verifiedLocation(root: string, id: number, tree: TaskWorktree) {
  const expected = taskLocation(root, tree.key, tree.base);
  if (!tree.key.startsWith(`${id}-`) || tree.directory !== expected.directory || tree.branch !== expected.branch ||
      !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(tree.base)) {
    throw new Error('Task worktree identity changed. Inspect the original session.');
  }
  return expected;
}

// Only a saved reservation may create a checkout. If Git finished before the
// previous session stopped, reconcile that exact checkout instead of adding another.
export async function provisionWorktree(origin: Workspace, id: number, reservation: TaskWorktree) {
  if (!reservation.provisioning) throw new Error('Cannot recreate an existing task worktree.');
  const tree = verifiedLocation(await realpath(origin.directory), id, reservation);
  assertWorkspace(origin, await workspace(origin.directory));
  const existing = await lstat(tree.directory).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (!existing) {
    try {
      await git('git', ['worktree', 'add', '--no-track', '-b', tree.branch, '--', tree.directory, tree.base],
        { cwd: origin.directory, timeout: 120000 });
    } catch {
      throw new Error(`Cannot create ${tree.branch} at ${tree.directory}. Inspect Git worktrees, hooks and permissions before retrying.`);
    }
  }
  await assertWorktree(origin.directory, id, tree);
  const { stdout } = await git('git', ['status', '--porcelain', '--untracked-files=normal'], { cwd: tree.directory, timeout: 10000 });
  if (stdout) throw new Error(`New checkout has local changes. Inspect ${tree.directory} before retrying.`);
  return tree;
}

export async function assertWorktree(origin: string, id: number, tree: TaskWorktree) {
  const [source, task] = await Promise.all([checkout(origin), checkout(tree.directory)]).catch(() => {
    throw new Error(`Task worktree unavailable. Restore ${tree.directory} on ${tree.branch} before continuing.`);
  });
  const expected = verifiedLocation(source.root, id, tree);
  if (task.root !== expected.directory || source.common !== task.common || task.branch !== expected.branch || task.head !== tree.base) {
    throw new Error(`Task worktree changed. Restore ${expected.directory} on ${expected.branch} at ${tree.base} before continuing.`);
  }
}

// A file-backed OMP extension is rebound in each subagent, sometimes on another thread.
// Carry only the generated identity in the native call id, never a path from the prompt.
export function worktreeCallId(tree: TaskWorktree, attempt: string) {
  return `factory-${tree.key}-${tree.base}-${attempt}`;
}

export async function workerWorktree(origin: string, callId: string | undefined) {
  const match = /^factory-(([1-9]\d*)-[a-f0-9]{12})-([a-f0-9]{40}|[a-f0-9]{64})-[a-f0-9-]{36}$/.exec(callId ?? '');
  if (!match) throw new Error('Missing Factory worktree assignment.');
  const tree = taskLocation(await realpath(origin), match[1], match[3]);
  await assertWorktree(origin, Number(match[2]), tree);
  return tree;
}

export async function worktreeDiff(origin: string, id: number, tree: TaskWorktree) {
  await assertWorktree(origin, id, tree);
  const { stdout } = await git('git', ['diff', '--no-ext-diff', '--no-textconv', '--no-color', tree.base, '--'],
    { cwd: tree.directory, timeout: 10000, maxBuffer: 16 * 1024 * 1024 });
  if (!stdout) throw new Error(`No tracked changes in ${tree.branch}. Inspect new files in ${tree.directory}.`);
  return { kind: 'diff', diff: stdout, label: `#${id} · ${tree.branch} · tracked changes` } as const;
}
