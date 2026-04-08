import { execSync } from 'node:child_process';

export interface ChangedFile {
  file: string;
  status: 'added' | 'modified' | 'deleted' | 'renamed';
}

const STATUS_MAP: Record<string, ChangedFile['status']> = {
  A: 'added',
  M: 'modified',
  D: 'deleted',
};

/**
 * Return the list of files changed between `since` and HEAD.
 * Falls back to an empty array when the command fails (e.g. not a git
 * repo, invalid ref, shallow clone).
 */
export function getChangedFiles(
  repoPath: string,
  since: string,
): ChangedFile[] {
  let output: string;
  try {
    output = execSync(`git diff --name-status ${since}...HEAD`, {
      cwd: repoPath,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return [];
  }

  if (!output) return [];

  const results: ChangedFile[] = [];

  for (const line of output.split('\n')) {
    const parts = line.split('\t');
    if (parts.length < 2) continue;

    const statusCode = parts[0]!;
    let status: ChangedFile['status'];
    let file: string;

    if (statusCode.startsWith('R')) {
      // Rename: R###\toldPath\tnewPath
      status = 'renamed';
      file = parts[2] ?? parts[1]!;
    } else {
      status = STATUS_MAP[statusCode] ?? 'modified';
      file = parts[1]!;
    }

    results.push({ file, status });
  }

  return results;
}

/** Return the current branch name, or 'HEAD' if detached. */
export function getCurrentBranch(repoPath: string): string {
  try {
    const branch = execSync('git rev-parse --abbrev-ref HEAD', {
      cwd: repoPath,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
    return branch || 'HEAD';
  } catch {
    return 'HEAD';
  }
}

/** Return the full SHA of the latest commit, or '' on error. */
export function getLatestCommitHash(repoPath: string): string {
  try {
    return execSync('git rev-parse HEAD', {
      cwd: repoPath,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return '';
  }
}
