import { basename } from 'node:path';
import { execFile } from 'node:child_process';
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

export function locationLabel(context: Workspace) {
  return `${context.project} · ${context.branch}`;
}
