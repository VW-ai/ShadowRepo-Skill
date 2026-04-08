import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { discoverFiles, buildDirectoryTree } from '../../src/code-intel/index.js';

let repoDir: string;

beforeEach(() => {
  repoDir = mkdtempSync(join(tmpdir(), 'sr-test-'));

  // .gitignore
  writeFileSync(join(repoDir, '.gitignore'), 'ignored-dir/\n');

  // README.md
  writeFileSync(join(repoDir, 'README.md'), '# Test Project');

  // package.json
  writeFileSync(join(repoDir, 'package.json'), '{}');

  // src/
  mkdirSync(join(repoDir, 'src'), { recursive: true });
  writeFileSync(join(repoDir, 'src', 'index.ts'), 'export const x = 1;');
  writeFileSync(join(repoDir, 'src', 'utils.ts'), 'export function foo() {}');
  writeFileSync(join(repoDir, 'src', 'index.test.ts'), 'test file');

  // src/deep/
  mkdirSync(join(repoDir, 'src', 'deep'), { recursive: true });
  writeFileSync(join(repoDir, 'src', 'deep', 'nested.ts'), 'const y = 2;');

  // docs/
  mkdirSync(join(repoDir, 'docs'), { recursive: true });
  writeFileSync(join(repoDir, 'docs', 'guide.md'), '# Guide');

  // ignored-dir/
  mkdirSync(join(repoDir, 'ignored-dir'), { recursive: true });
  writeFileSync(join(repoDir, 'ignored-dir', 'skip.ts'), 'should be ignored');

  // node_modules/dep/
  mkdirSync(join(repoDir, 'node_modules', 'dep'), { recursive: true });
  writeFileSync(join(repoDir, 'node_modules', 'dep', 'index.js'), 'module.exports = {}');
});

afterEach(() => {
  rmSync(repoDir, { recursive: true, force: true });
});

describe('discoverFiles', () => {
  it('discovers source files', () => {
    const result = discoverFiles(repoDir);

    expect(result.sourceFiles).toContain('src/index.ts');
    expect(result.sourceFiles).toContain('src/utils.ts');
    expect(result.sourceFiles).toContain('src/deep/nested.ts');

    // Should not contain node_modules, ignored-dir, or test files
    for (const f of result.sourceFiles) {
      expect(f).not.toMatch(/node_modules/);
      expect(f).not.toMatch(/ignored-dir/);
    }
  });

  it('respects .gitignore', () => {
    const result = discoverFiles(repoDir);

    const allFiles = [
      ...result.sourceFiles,
      ...result.documents,
      ...result.importantFiles,
    ];
    expect(allFiles).not.toContain('ignored-dir/skip.ts');
  });

  it('detects documents', () => {
    const result = discoverFiles(repoDir);

    expect(result.documents).toContain('README.md');
    expect(result.documents).toContain('docs/guide.md');
  });

  it('detects important files', () => {
    const result = discoverFiles(repoDir);

    expect(result.importantFiles).toContain('README.md');
    expect(result.importantFiles).toContain('package.json');
  });

  it('skips test files', () => {
    const result = discoverFiles(repoDir);

    expect(result.sourceFiles).not.toContain('src/index.test.ts');
  });
});

describe('buildDirectoryTree', () => {
  it('builds a tree from discovered source files', () => {
    const result = discoverFiles(repoDir);
    const tree = buildDirectoryTree(result.sourceFiles);

    expect(tree).toBeTruthy();
    expect(typeof tree).toBe('string');
    expect(tree.length).toBeGreaterThan(0);
    expect(tree).toContain('src/');
  });
});
