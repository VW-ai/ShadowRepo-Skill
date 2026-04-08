import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SpecStore } from '../store/index.js';
import { discoverFiles } from '../code-intel/index.js';
import { getChangedFiles } from '../code-intel/index.js';

export function registerCoverageTools(
  server: McpServer,
  store: SpecStore,
  repoPath: string,
): void {
  // ── Tool 1: get_coverage_report ─────────────────────────────────────
  server.tool(
    'get_coverage_report',
    'Get extraction coverage: how many files have specs, which files are uncovered, and breakdown by type/state/feature. Use this to track progress and find gaps.',
    {},
    async () => {
      const { sourceFiles } = await discoverFiles(repoPath);
      const coveredFiles = store.getCoveredFiles();
      const coveredSet = new Set(coveredFiles);

      const uncovered = sourceFiles.filter((f) => !coveredSet.has(f));
      const stats = store.getStats();

      const totalSourceFiles = sourceFiles.length;
      const coveragePercent =
        totalSourceFiles > 0
          ? Math.round((coveredSet.size / totalSourceFiles) * 100)
          : 0;

      const result = {
        ...stats,
        total_source_files: totalSourceFiles,
        coverage_percent: coveragePercent,
        uncovered_files: uncovered.slice(0, 50),
        uncovered_remaining:
          uncovered.length > 50 ? uncovered.length - 50 : 0,
      };

      return {
        content: [
          { type: 'text' as const, text: JSON.stringify(result, null, 2) },
        ],
      };
    },
  );

  // ── Tool 2: get_changed_files ───────────────────────────────────────
  server.tool(
    'get_changed_files',
    'Get files changed since a commit or branch. Use this for incremental updates after code changes.',
    {
      since: z
        .string()
        .describe(
          'Commit hash or branch name to diff against (e.g. "main", "abc123")',
        ),
    },
    async ({ since }) => {
      const changedFiles = await getChangedFiles(repoPath, since);

      const filesWithSpecs: string[] = [];
      const filesWithoutSpecs: string[] = [];
      let specsAffected = 0;

      for (const changed of changedFiles) {
        const specs = store.getSpecsByFile(changed.file);
        if (specs.length > 0) {
          filesWithSpecs.push(changed.file);
          specsAffected += specs.length;
        } else {
          filesWithoutSpecs.push(changed.file);
        }
      }

      const result = {
        changed_files: changedFiles,
        files_with_specs: filesWithSpecs,
        files_without_specs: filesWithoutSpecs,
        total_changed: changedFiles.length,
        specs_affected: specsAffected,
      };

      return {
        content: [
          { type: 'text' as const, text: JSON.stringify(result, null, 2) },
        ],
      };
    },
  );
}
