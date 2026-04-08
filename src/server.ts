import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SpecStore } from './store/index.js';
import { registerAllTools } from './tools/index.js';

const repoPath = resolve(process.argv[2] || process.env.SHADOWREPO_TARGET || '.');
const dbPath = process.argv[3] || join(repoPath, '.shadowrepo', 'specs.db');

mkdirSync(join(repoPath, '.shadowrepo'), { recursive: true });

const store = new SpecStore(dbPath);

const server = new McpServer({
  name: 'shadowrepo',
  version: '0.1.0',
});

registerAllTools(server, store, repoPath);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`[shadowrepo-mcp] started — target: ${repoPath}, db: ${dbPath}`);
}

main().catch((err) => {
  console.error('[shadowrepo-mcp] fatal:', err);
  process.exit(1);
});
