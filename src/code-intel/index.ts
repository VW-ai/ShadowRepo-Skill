export {
  type DiscoveryOptions,
  type DiscoveryResult,
  discoverFiles,
  buildDirectoryTree,
} from './file-discovery.js';

export {
  type ChangedFile,
  getChangedFiles,
  getCurrentBranch,
  getLatestCommitHash,
} from './git-ops.js';
