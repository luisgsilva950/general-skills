import { expect, test } from 'bun:test';
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { assertWorktree, provisionWorktree, reserveWorktree, workerWorktree, workspace, worktreeCallId, worktreeDiff } from './workspace';

const exec = promisify(execFile);
async function git(cwd: string, ...args: string[]) {
  const { stdout } = await exec('git', args, { cwd, env: {
    PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Fixture', GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
    GIT_COMMITTER_NAME: 'Fixture', GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
  } });
  return stdout.trimEnd();
}

test('a crash before or after worktree add reuses the saved identity and original HEAD', async () => {
  const temp = await realpath(await mkdtemp(join(tmpdir(), 'factory-resume-')));
  const root = join(temp, 'app');
  try {
    await mkdir(root);
    await git(root,'init','-q','-b','main');
    const tree = await git(root,'write-tree');
    const original = await git(root,'commit-tree',tree,'-m','Original');
    await git(root,'update-ref','refs/heads/main',original);
    const origin = await workspace(root);
    const reserved = await reserveWorktree(origin,7);
    const next = await git(root,'commit-tree',tree,'-p',original,'-m','Later');
    await git(root,'update-ref','refs/heads/main',next);
    const resumed = await provisionWorktree(origin,7,reserved);
    expect(await git(resumed.directory,'rev-parse','HEAD')).toBe(original);
    expect(await git(root,'rev-parse','HEAD')).toBe(next);
    const reconciled = await provisionWorktree(origin,7,reserved);
    expect(reconciled.directory).toBe(reserved.directory);
    expect(await git(reconciled.directory,'branch','--show-current')).toBe(reserved.branch);
    expect((await git(root,'worktree','list','--porcelain')).match(/^worktree /gm)).toHaveLength(2);
    await expect(provisionWorktree(origin,7,{...reserved,directory:root})).rejects.toThrow('identity changed');
    await writeFile(join(resumed.directory,'uncommitted'), 'Keep this file');
    await expect(provisionWorktree(origin,7,reserved)).rejects.toThrow('local changes');
    expect(await readFile(join(resumed.directory,'uncommitted'),'utf8')).toBe('Keep this file');
  } finally {
    await rm(temp,{recursive:true,force:true});
  }
});

test('two teams edit the same file from clean HEAD, reuse their own candidate and fail closed on checkout changes', async () => {
  const temp = await realpath(await mkdtemp(join(tmpdir(), 'factory-worktrees-')));
  const root = join(temp, 'Example app');
  const file = (dir: string) => join(dir, 'orders.txt');
  try {
    await mkdir(root);
    await expect(reserveWorktree(await workspace(root),1)).rejects.toThrow('committed HEAD');
    await git(root, 'init', '-q', '-b', 'main');
    const origin = await workspace(root);
    await expect(reserveWorktree(origin,1)).rejects.toThrow('committed HEAD');
    await writeFile(file(root), 'committed\n');
    await git(root, 'update-index', '--add', 'orders.txt');
    const base = await git(root, 'commit-tree', await git(root, 'write-tree'), '-m', 'Fixture');
    await git(root, 'update-ref', 'refs/heads/main', base);
    await writeFile(file(root), 'staged\n');
    await git(root, 'update-index', 'orders.txt');
    await writeFile(file(root), 'local\n');
    await writeFile(join(root,'local-only'), 'not part of HEAD');
    const [first,second] = await Promise.all([reserveWorktree(origin,1),reserveWorktree(origin,2)]);
    const [a,b] = await Promise.all([provisionWorktree(origin,1,first),provisionWorktree(origin,2,second)]);
    expect(a.directory).not.toBe(b.directory);
    expect(a.branch).not.toBe(b.branch);
    for (const tree of [a,b]) {
      expect(tree.base).toBe(base);
      expect(await readFile(file(tree.directory),'utf8')).toBe('committed\n');
      expect(await git(tree.directory, 'status', '--porcelain')).toBe('');
      expect(await Bun.file(join(tree.directory,'local-only')).exists()).toBe(false);
    }
    await Promise.all([writeFile(file(a.directory),'first\n'),writeFile(file(b.directory),'second\n')]);
    for (const [tree,id,own,other] of [[a,1,'first','second'],[b,2,'second','first']] as const) {
      const call = worktreeCallId(tree,crypto.randomUUID());
      const resumed = await workerWorktree(root,call);
      expect(await readFile(file(resumed.directory),'utf8')).toBe(`${own}\n`);
      const {diff} = await worktreeDiff(root,id,tree);
      expect(diff).toContain(`+${own}`);
      expect(diff).not.toContain(other);
      expect(diff).not.toContain('local');
    }
    expect(await readFile(file(root),'utf8')).toBe('local\n');
    expect(await git(root, 'show', ':orders.txt')).toBe('staged');
    await expect(assertWorktree(root,1,b)).rejects.toThrow('changed');
    await expect(workerWorktree(root,'factory-../other')).rejects.toThrow('assignment');
    await git(a.directory,'switch','-q','-c','unexpected');
    await expect(assertWorktree(root,1,a)).rejects.toThrow('changed');
    await rename(b.directory,join(temp,'moved'));
    await expect(assertWorktree(root,2,b)).rejects.toThrow('unavailable');
    await expect(provisionWorktree(origin,2,b)).rejects.toThrow('Cannot recreate');
  } finally {
    await rm(temp,{recursive:true,force:true});
  }
});
