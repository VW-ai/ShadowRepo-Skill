import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SpecStore } from '../store/index.js';
import type { SpecType } from '../types.js';

export function registerQueryTools(
  server: McpServer,
  store: SpecStore,
  repoPath: string,
): void {
  server.tool(
    'query_specs',
    'Query existing specs by file path, feature name, spec type, or spec_id. Use this to check what has already been extracted or to provide context for code changes.',
    {
      by: z
        .enum(['file', 'feature', 'type', 'spec_id'])
        .describe('Query dimension'),
      value: z
        .string()
        .describe(
          'The file path, feature name, spec type, or spec_id to query',
        ),
    },
    async ({ by, value }) => {
      switch (by) {
        case 'file': {
          const specs = store.getSpecsByFile(value);
          const result = {
            query: { by, value },
            count: specs.length,
            specs,
          };
          return {
            content: [
              { type: 'text' as const, text: JSON.stringify(result, null, 2) },
            ],
          };
        }

        case 'feature': {
          const specs = store.getSpecsByFeature(value);
          const result = {
            query: { by, value },
            count: specs.length,
            specs,
          };
          return {
            content: [
              { type: 'text' as const, text: JSON.stringify(result, null, 2) },
            ],
          };
        }

        case 'type': {
          const specs = store.getSpecsByType(value as SpecType);
          const result = {
            query: { by, value },
            count: specs.length,
            specs,
          };
          return {
            content: [
              { type: 'text' as const, text: JSON.stringify(result, null, 2) },
            ],
          };
        }

        case 'spec_id': {
          const spec = store.getSpec(value);
          if (!spec) {
            const result = {
              query: { by, value },
              count: 0,
              specs: [],
              related_specs: [],
            };
            return {
              content: [
                {
                  type: 'text' as const,
                  text: JSON.stringify(result, null, 2),
                },
              ],
            };
          }

          const relatedSpecs = store.getRelatedSpecs(value);
          const result = {
            query: { by, value },
            count: 1,
            specs: [spec],
            related_specs: relatedSpecs,
          };
          return {
            content: [
              { type: 'text' as const, text: JSON.stringify(result, null, 2) },
            ],
          };
        }
      }
    },
  );
}
