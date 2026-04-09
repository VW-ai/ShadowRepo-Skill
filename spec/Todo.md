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
- [ ] src/tools/query.ts + coverage.ts — query_specs, get_coverage_report, get_changed_files, scan_status

### Batch 4: Wiring
- [ ] src/tools/index.ts — registerAllTools()
- [ ] src/server.ts — CLI args → store → tools → transport

### Batch 5: Tests + Docs
- [ ] tests/store/spec-store.test.ts
- [ ] tests/code-intel/file-discovery.test.ts + git-ops.test.ts
- [ ] tests/integration/server.test.ts
- [ ] README.md

### Verification
- [x] pnpm build — TypeScript 编译通过
- [ ] pnpm test — 全部测试通过

### Benchmark: Kysely 回归（已完成首轮）
- [x] 用新 server 对 Kysely 跑 E2E distillation（4 配置对比）
- [ ] 复用 26 条 KB-1~KB-26 ground truth 对比（待做质量评估）
- [x] 目标修正：~150-200 高质量 specs, coverage ≥ 90%（500+ specs 信息密度过低）
- [x] 结果：v3 纯存储层 174 specs / 93% coverage / 812s — 见 benchmark/results/RESULTS.md

### Benchmark: Remix 新基线（无基线，泛化性验证）
- [ ] 建立 Remix Key Specs ground truth（Claude 辅助生成 + 人工审核）
- [ ] 首次 E2E distillation，建立初始基线
- [ ] 评估：monorepo 结构、多 package、文件规模（415+ files）

### Benchmark: Claude Code（大规模压力测试）
- [ ] 评估 repo 规模（文件数、LOC、语言分布）
- [ ] 建立 Key Specs ground truth
- [ ] E2E distillation + 分区策略验证
- [ ] 评估：超大 repo 的 coverage / 耗时 / spec 质量上限

## Phase 2 (v0.2)

- [ ] tree-sitter symbol extraction
- [ ] code-graph + PageRank
- [ ] get_file_context, get_feature_context tools
- [ ] get_stale_specs, mark_specs_stale tools
- [ ] .shadowrepo/config.json 用户自定义
- [ ] 独立 CLI (`shadowrepo status --watch`) — TUI 实时进度

## 延期

- **CLAUDE.md 模板 A/B 测试** — 不同措辞对 spec 质量的影响
- **耗时优化** — MCP-first 1204s vs pipeline 805s
