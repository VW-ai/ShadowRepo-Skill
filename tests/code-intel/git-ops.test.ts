import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execSync } from 'node:child_process';
import {
  getChangedFiles,
  getCurrentBranch,
  getLatestCommitHash,
} from '../../src/code-intel/index.js';

let repoDir: string;

beforeEach(() => {
  repoDir = mkdtempSync(join(tmpdir(), 'sr-git-test-'));

  // Initialize a git repo with an initial commit
  execSync('git init', { cwd: repoDir });
  execSync('git config user.email "test@test.com"', { cwd: repoDir });
  execSync('git config user.name "Test"', { cwd: repoDir });

  // Create initial file and commit
  writeFileSync(join(repoDir, 'file.txt'), 'initial content');
  execSync('git add .', { cwd: repoDir });
  execSync('git commit -m "initial commit"', { cwd: repoDir });
});

afterEach(() => {
  rmSync(repoDir, { recursive: true, force: true });
});

describe('getChangedFiles', () => {
  it('detects modifications', () => {
    // Modify the tracked file and commit
    writeFileSync(join(repoDir, 'file.txt'), 'modified content');
    execSync('git add .', { cwd: repoDir });
    execSync('git commit -m "modify file"', { cwd: repoDir });

    const changed = getChangedFiles(repoDir, 'HEAD~1');

    expect(changed).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ file: 'file.txt', status: 'modified' }),
      ]),
    );
  });

  it('detects additions', () => {
    // Add a new file and commit
    writeFileSync(join(repoDir, 'newfile.txt'), 'new content');
    execSync('git add .', { cwd: repoDir });
    execSync('git commit -m "add new file"', { cwd: repoDir });

    const changed = getChangedFiles(repoDir, 'HEAD~1');

    expect(changed).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ file: 'newfile.txt', status: 'added' }),
      ]),
    );
  });

  it('handles invalid ref gracefully', () => {
    const changed = getChangedFiles(repoDir, 'nonexistent');

    expect(changed).toEqual([]);
  });
});

describe('getCurrentBranch', () => {
  it('returns the current branch name', () => {
    const branch = getCurrentBranch(repoDir);

    // Git default branch may be 'main' or 'master' depending on config
    expect(['main', 'master']).toContain(branch);
  });
});

describe('getLatestCommitHash', () => {
  it('returns a 40-character hex string', () => {
    const hash = getLatestCommitHash(repoDir);

    expect(hash).toMatch(/^[0-9a-f]{40}$/);
  });
});
