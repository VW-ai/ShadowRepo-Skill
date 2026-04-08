# Todo — 工作计划

> 实现计划 + 延期任务。基于 approved plan (shimmying-mapping-moth.md)。

## v0.1 实现（6 batches）

### Batch 0: Scaffold
- [x] package.json, tsconfig.json, .gitignore, vitest.config.ts
- [x] bin/shadowrepo-mcp.js
- [x] Context OS (CLAUDE.md + spec/)
- [ ] git submodule setup (context/ → ShadowRepo)
- [ ] pnpm install

### Batch 1: Foundations
- [ ] src/types.ts — Spec, Feature, Anchor, Relation (见 Schema/Types.md)
- [ ] src/config.ts — SOURCE_EXTS, EXCLUDE_DIRS, EXCLUDE_PATTERNS

### Batch 2: Core Modules (3 并行)
- [ ] src/store/spec-store.ts + schema.sql.ts — SQLite CRUD + batch + stats
- [ ] src/code-intel/file-discovery.ts + git-ops.ts — file walker + git diff
- [ ] templates/CLAUDE.md.template — distillation methodology prompt

### Batch 3: Tool Handlers (3 并行)
- [ ] src/tools/scan.ts — get_repo_structure, read_source_files, read_documents
- [ ] src/tools/write.ts — save_specs, save_features
- [ ] src/tools/query.ts + coverage.ts — query_specs, get_coverage_report, get_changed_files

### Batch 4: Wiring
- [ ] src/tools/index.ts — registerAllTools()
- [ ] src/server.ts — CLI args → store → tools → transport

### Batch 5: Tests + Docs
- [ ] tests/store/spec-store.test.ts
- [ ] tests/code-intel/file-discovery.test.ts + git-ops.test.ts
- [ ] tests/integration/server.test.ts
- [ ] README.md

### Verification
- [ ] pnpm build — TypeScript 编译通过
- [ ] pnpm test — 全部测试通过
- [ ] Kysely E2E: specs >= 500, coverage >= 90%

## Phase 2 (v0.2)

- [ ] tree-sitter symbol extraction
- [ ] code-graph + PageRank
- [ ] get_file_context, get_feature_context tools
- [ ] get_stale_specs, mark_specs_stale tools
- [ ] .shadowrepo/config.json 用户自定义

## 延期

- **Remix 验证** — 415+ files monorepo，确认泛化性
- **CLAUDE.md 模板 A/B 测试** — 不同措辞对 spec 质量的影响
- **耗时优化** — MCP-first 1204s vs pipeline 805s
