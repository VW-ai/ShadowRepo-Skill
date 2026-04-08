import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SpecStore } from '../store/index.js';
import type { Spec, Anchor, Relation } from '../types.js';

export function registerWriteTools(
  server: McpServer,
  store: SpecStore,
  repoPath: string,
): void {
  // ── save_specs ────────────────────────────────────────────
  server.tool(
    'save_specs',
    'Save extracted spec objects to the Shadow Repo. Call this after analyzing code to persist your findings. Specs must have at least one anchor.',
    {
      specs: z
        .array(
          z.object({
            spec_id: z
              .string()
              .describe('Unique ID: {feature_name}/{type}/{short_slug}'),
            feature_name: z
              .string()
              .describe('Feature this spec belongs to'),
            type: z.enum([
              'intent',
              'decision',
              'constraint',
              'contract',
              'convention',
              'change',
              'context',
            ]),
            summary: z
              .string()
              .describe('One-line description of the knowledge'),
            detail: z
              .string()
              .optional()
              .describe('Extended explanation if needed'),
            anchors: z
              .array(
                z.object({
                  file: z
                    .string()
                    .describe('Relative path to source file'),
                  symbols: z
                    .array(z.string())
                    .optional()
                    .describe(
                      'Function/class/type names at this location',
                    ),
                  line_range: z
                    .tuple([z.number(), z.number()])
                    .optional()
                    .describe('[startLine, endLine]'),
                }),
              )
              .min(1)
              .describe(
                'Code locations this spec is anchored to (at least one required)',
              ),
            relations: z
              .array(
                z.object({
                  type: z
                    .enum([
                      'depends_on',
                      'conflicts_with',
                      'supersedes',
                      'relates_to',
                    ])
                    .describe('Relationship type'),
                  target_spec_id: z
                    .string()
                    .describe('spec_id of the related spec'),
                  description: z
                    .string()
                    .optional()
                    .describe('Why this relationship exists'),
                }),
              )
              .default([])
              .describe('Relationships to other specs'),
            confidence: z
              .number()
              .min(0)
              .max(1)
              .describe('0.9=fact, 0.7=inference, 0.5=guess'),
          }),
        )
        .describe('Array of spec objects to save'),
    },
    async ({ specs }) => {
      const now = new Date().toISOString();

      const mapped: Spec[] = specs.map((input) => ({
        spec_id: input.spec_id,
        feature_name: input.feature_name,
        type: input.type,
        summary: input.summary,
        detail: input.detail,
        anchors: input.anchors as Anchor[],
        relations: input.relations as Relation[],
        confidence: input.confidence,
        state: 'active' as const,
        provenance: 'code_scan',
        created_at: now,
        updated_at: now,
      }));

      await store.saveSpecs(mapped);
      const stats = await store.getStats();

      return {
        content: [
          {
            type: 'text' as const,
            text: `Saved ${specs.length} specs. Totals: ${stats.total_specs} specs, ${stats.covered_files} files covered.`,
          },
        ],
      };
    },
  );

  // ── save_features ─────────────────────────────────────────
  server.tool(
    'save_features',
    'Save feature definitions to the Shadow Repo. Call this after identifying the feature taxonomy.',
    {
      features: z
        .array(
          z.object({
            feature_id: z
              .string()
              .describe('Unique slug in kebab-case'),
            name: z.string().describe('Human-readable feature name'),
            type: z.enum(['business', 'platform', 'cross-cutting']),
            description: z
              .string()
              .describe('One-sentence description'),
            key_files: z
              .array(z.string())
              .describe('Files implementing this feature'),
            parent: z
              .string()
              .optional()
              .describe('Parent feature_id for sub-features'),
          }),
        )
        .describe('Array of feature definitions'),
    },
    async ({ features }) => {
      await store.saveFeatures(features);
      const all = await store.getAllFeatures();

      return {
        content: [
          {
            type: 'text' as const,
            text: `Saved ${features.length} features. Total features: ${all.length}.`,
          },
        ],
      };
    },
  );
}
