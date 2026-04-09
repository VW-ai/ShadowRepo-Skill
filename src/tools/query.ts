import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SpecStore } from '../store/index.js';

const SCHEMA_DESCRIPTION = `
## Shadow Repo Database Schema

### specs — core knowledge units
- spec_id      TEXT PK    — format: {feature_slug}/{type}/{short_slug}
- feature_name TEXT       — which feature this spec belongs to
- type         TEXT       — intent|decision|constraint|contract|convention|change|context
- state        TEXT       — active|stale|superseded|archived (default: active)
- confidence   REAL       — 0.9=fact, 0.7=inference, 0.5=guess
- created_at   TEXT
- updated_at   TEXT
- data         TEXT       — full JSON: {spec_id, feature_name, type, summary, detail, anchors, relations, confidence, state, ...}

### spec_files — many-to-many: which files a spec is anchored to
- spec_id   TEXT
- file_path TEXT
- PRIMARY KEY (spec_id, file_path)

### spec_relations — directed edges between specs
- source_spec_id TEXT
- target_spec_id TEXT
- type           TEXT  — depends_on|conflicts_with|supersedes|relates_to
- description    TEXT

### features — tree of logical groupings (product = root, sub-features branch out)
- feature_id  TEXT PK  — kebab-case slug
- name        TEXT     — human-readable name
- type        TEXT     — business|platform|cross-cutting
- description TEXT
- parent      TEXT     — parent feature_id (null = root)
- data        TEXT     — full JSON

### Indexes
- spec_files(file_path), specs(feature_name), specs(type), specs(state)
- spec_relations(target_spec_id), features(type)

### Tips
- Use json_extract(data, '$.summary') to get spec summary without parsing full JSON
- Join spec_files to find specs for a file, or co-anchored files (self-join)
- Walk feature tree via parent field
- spec_relations is directed but query both directions for full picture
`.trim();

export function registerQueryTools(
  server: McpServer,
  store: SpecStore,
  repoPath: string,
): void {
  server.tool(
    'query',
    'Run a read-only SQL query against the Shadow Repo knowledge database. Returns rows as JSON. Use this to explore specs, features, relations, and file coverage in whatever way you need.',
    {
      sql: z
        .string()
        .describe('SQL SELECT query to run against the specs database'),
    },
    async ({ sql: userSql }) => {
      const trimmed = userSql.trim();

      // Safety: only allow SELECT / WITH / PRAGMA
      const first = trimmed.split(/\s/)[0].toUpperCase();
      if (!['SELECT', 'WITH', 'PRAGMA'].includes(first)) {
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({ error: 'Only SELECT, WITH, and PRAGMA queries are allowed.' }),
          }],
        };
      }

      try {
        const rows = store.rawQuery(trimmed);
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({ row_count: rows.length, rows }, null, 2),
          }],
        };
      } catch (err) {
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({ error: String(err), schema: SCHEMA_DESCRIPTION }),
          }],
        };
      }
    },
  );

  server.tool(
    'get_schema',
    'Get the database schema with explanations. Call this first to understand the data model before writing queries.',
    {},
    async () => {
      return {
        content: [{ type: 'text' as const, text: SCHEMA_DESCRIPTION }],
      };
    },
  );
}
