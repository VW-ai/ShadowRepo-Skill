import { readdirSync, readFileSync, statSync, openSync, readSync, closeSync } from 'node:fs';
import { join, relative, extname, basename, dirname } from 'node:path';
import ignore, { type Ignore } from 'ignore';
import {
  SOURCE_EXTS,
  SKIP_PATTERNS,
  DOCUMENT_PATTERNS,
  IMPORTANT_FILES,
  MAX_FILE_SIZE_BYTES,
  FALLBACK_EXCLUDE_DIRS,
} from '../config.js';

export interface DiscoveryOptions {
  skipPatterns?: string[];
  maxFileSizeBytes?: number;
}

export interface DiscoveryResult {
  sourceFiles: string[];
  documents: string[];
  importantFiles: string[];
}

/**
 * Walk a repository, returning categorised file lists while respecting
 * .gitignore rules and the project's own skip patterns.
 */
export function discoverFiles(
  repoPath: string,
  options?: DiscoveryOptions,
): DiscoveryResult {
  const ig: Ignore = ignore();
  const maxSize = options?.maxFileSizeBytes ?? MAX_FILE_SIZE_BYTES;
  const skip = options?.skipPatterns ?? SKIP_PATTERNS;

  // Load .gitignore if present
  try {
    const gitignore = readFileSync(join(repoPath, '.gitignore'), 'utf-8');
    ig.add(gitignore);
  } catch {
    // No .gitignore — rely on FALLBACK_EXCLUDE_DIRS
  }

  ig.add(skip);

  const sourceFiles: string[] = [];
  const documents: string[] = [];
  const importantFiles: string[] = [];

  function walk(dir: string): void {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch (err) {
      console.error(`file-discovery: cannot read directory ${dir}: ${err}`);
      return;
    }

    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      const relPath = relative(repoPath, fullPath);

      if (entry.isDirectory()) {
        // Always skip well-known heavy directories
        if (FALLBACK_EXCLUDE_DIRS.has(entry.name)) continue;

        // The ignore library requires a trailing slash for directory patterns
        if (ig.ignores(relPath + '/')) continue;

        walk(fullPath);
        continue;
      }

      if (!entry.isFile()) continue;

      // Check ignore rules for files
      if (ig.ignores(relPath)) continue;

      // (a) Important project files
      if (IMPORTANT_FILES.includes(entry.name)) {
        importantFiles.push(relPath);
      }

      // (b) Documentation files
      if (isDocument(relPath)) {
        documents.push(relPath);
      }

      // (c) Size gate
      let size: number;
      try {
        size = statSync(fullPath).size;
      } catch {
        continue;
      }
      if (size > maxSize) continue;

      // (d) Extension gate
      const ext = extname(entry.name);
      if (!SOURCE_EXTS.has(ext)) continue;

      // (e) Binary detection — check first 512 bytes for null byte
      if (isBinary(fullPath)) continue;

      // (f) Accept
      sourceFiles.push(relPath);
    }
  }

  walk(repoPath);

  return { sourceFiles, documents, importantFiles };
}

/** Check whether a relative path matches any DOCUMENT_PATTERNS. */
function isDocument(relPath: string): boolean {
  const ext = extname(relPath);
  const inDocsDir =
    relPath.startsWith('docs/') || relPath.startsWith('.github/');

  // Only accept .md files or files living under docs/ / .github/
  if (ext !== '.md' && !inDocsDir) return false;

  return DOCUMENT_PATTERNS.some((re) => re.test(relPath));
}

/** Read the first 512 bytes and look for a null byte. */
function isBinary(filePath: string): boolean {
  let fd: number | undefined;
  try {
    fd = openSync(filePath, 'r');
    const buf = Buffer.alloc(512);
    const bytesRead = readSync(fd, buf, 0, 512, 0);
    for (let i = 0; i < bytesRead; i++) {
      if (buf[i] === 0) return true;
    }
    return false;
  } catch {
    return false;
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

// ── Directory tree ──────────────────────────────────────────────────────

/**
 * Build a human-readable directory tree from a list of relative source
 * file paths, annotating each directory with its file count.
 *
 * Directories deeper than `maxDepth` are collapsed into their parent.
 */
export function buildDirectoryTree(
  sourceFiles: string[],
  maxDepth: number = 3,
): string {
  interface TreeNode {
    children: Map<string, TreeNode>;
    fileCount: number;
  }

  const root: TreeNode = { children: new Map(), fileCount: 0 };

  // Insert every file into the tree
  for (const file of sourceFiles) {
    const parts = dirname(file).split('/').filter(Boolean);
    // '.' means the file is at repo root — no directory to record
    if (parts.length === 1 && parts[0] === '.') {
      root.fileCount++;
      continue;
    }

    let node = root;
    for (const part of parts) {
      if (!node.children.has(part)) {
        node.children.set(part, { children: new Map(), fileCount: 0 });
      }
      node = node.children.get(part)!;
    }
    node.fileCount++;
  }

  const lines: string[] = [];

  function render(node: TreeNode, depth: number, prefix: string): void {
    // Sort children alphabetically for deterministic output
    const sorted = [...node.children.entries()].sort(([a], [b]) =>
      a.localeCompare(b),
    );

    for (const [name, child] of sorted) {
      const totalFiles = countFiles(child);
      const indent = '  '.repeat(depth);
      lines.push(`${indent}${name}/ (${totalFiles} source file${totalFiles === 1 ? '' : 's'})`);

      if (depth + 1 < maxDepth) {
        render(child, depth + 1, prefix);
      }
    }
  }

  function countFiles(node: TreeNode): number {
    let total = node.fileCount;
    for (const child of node.children.values()) {
      total += countFiles(child);
    }
    return total;
  }

  // Root-level files
  if (root.fileCount > 0) {
    lines.push(`. (${root.fileCount} source file${root.fileCount === 1 ? '' : 's'})`);
  }

  render(root, 0, '');

  return lines.join('\n');
}
