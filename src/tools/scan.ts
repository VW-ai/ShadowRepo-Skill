import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SpecStore } from '../store/index.js';
import { discoverFiles, buildDirectoryTree } from '../code-intel/index.js';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MAX_FILE_SIZE_BYTES } from '../config.js';

export function registerScanTools(
  server: McpServer,
  store: SpecStore,
  repoPath: string,
): void {
  // ── Tool 1: get_repo_structure ───────────────────────────────────────
  server.tool(
    'get_repo_structure',
    'Get the source file list, directory tree, and document inventory of the target repository. Call this FIRST to understand the codebase layout before extraction.',
    {},
    async () => {
      const { sourceFiles, documents, importantFiles } =
        await discoverFiles(repoPath);

      const directoryTree = buildDirectoryTree(sourceFiles);

      // Read README excerpt (first 3000 chars)
      let readmeExcerpt = '[No README.md found]';
      const readmePath = join(repoPath, 'README.md');
      if (existsSync(readmePath)) {
        try {
          const full = readFileSync(readmePath, 'utf-8');
          readmeExcerpt = full.slice(0, 3000);
        } catch {
          readmeExcerpt = '[Error reading README.md]';
        }
      }

      const result = {
        total_source_files: sourceFiles.length,
        directory_tree: directoryTree,
        readme_excerpt: readmeExcerpt,
        files: sourceFiles,
        documents: documents.map((d) => d),
      };

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  // ── Tool 2: read_source_files ────────────────────────────────────────
  server.tool(
    'read_source_files',
    'Read the contents of source files from the target repository. Use this to examine code before extracting specs. Maximum 10 files per call.',
    {
      file_paths: z
        .array(z.string())
        .max(10)
        .describe('Relative file paths to read'),
    },
    async ({ file_paths }) => {
      const paths = file_paths.slice(0, 10);
      const result: Record<string, string> = {};

      for (const filePath of paths) {
        const absolute = join(repoPath, filePath);

        if (!existsSync(absolute)) {
          result[filePath] = `[File not found: ${filePath}]`;
          continue;
        }

        try {
          const stats = statSync(absolute);

          if (stats.size > MAX_FILE_SIZE_BYTES) {
            // Read first 200 lines for oversized files
            const raw = readFileSync(absolute, 'utf-8');
            const lines = raw.split('\n').slice(0, 200);
            result[filePath] =
              lines.join('\n') +
              `\n[... truncated at 200 lines, file is ${stats.size} bytes]`;
          } else {
            result[filePath] = readFileSync(absolute, 'utf-8');
          }
        } catch (err) {
          result[filePath] = `[Error reading file: ${err}]`;
        }
      }

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
