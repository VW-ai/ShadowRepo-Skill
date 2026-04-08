/**
 * Shadow Repo — Configuration Constants
 */

export const SOURCE_EXTS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
  '.py', '.rb', '.go', '.rs', '.java', '.kt', '.swift',
  '.vue', '.svelte', '.astro',
  '.c', '.cpp', '.h', '.hpp', '.cs',
]);

/** Layered on top of .gitignore via the `ignore` library. */
export const SKIP_PATTERNS: string[] = [
  '**/*.test.*',
  '**/*.spec.*',
  '**/__tests__/**',
  '**/*.d.ts',
  '**/*.min.*',
  '**/fixture/**',
  '**/fixtures/**',
  '**/mock/**',
  '**/mocks/**',
  '.shadowrepo/**',
];

/** Regex patterns to detect documentation files during walk. */
export const DOCUMENT_PATTERNS: RegExp[] = [
  /^README\.md$/i,
  /^CONTRIBUTING\.md$/i,
  /^CHANGELOG\.md$/i,
  /^ARCHITECTURE\.md$/i,
  /^CLAUDE\.md$/i,
  /^docs\//i,
  /^\.github\//i,
  /^ADR[-_]/i,
];

/** Project manifest / config files worth surfacing. */
export const IMPORTANT_FILES: string[] = [
  'README.md',
  'package.json',
  'tsconfig.json',
  'pyproject.toml',
  'setup.py',
  'go.mod',
  'Cargo.toml',
  'pom.xml',
  'build.gradle',
];

export const MAX_FILE_SIZE_BYTES = 102_400; // 100 KB

/** Fallback when .gitignore is unavailable. */
export const FALLBACK_EXCLUDE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', '.next',
  'coverage', '.turbo', '.cache', '__pycache__', '.venv',
  'vendor', 'target', '.shadowrepo',
]);
