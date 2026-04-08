import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { SpecStore } from '../store/index.js';
import { registerScanTools } from './scan.js';
import { registerWriteTools } from './write.js';
import { registerQueryTools } from './query.js';
import { registerCoverageTools } from './coverage.js';

export function registerAllTools(
  server: McpServer,
  store: SpecStore,
  repoPath: string,
): void {
  registerScanTools(server, store, repoPath);
  registerWriteTools(server, store, repoPath);
  registerQueryTools(server, store, repoPath);
  registerCoverageTools(server, store, repoPath);
}
