# Benchmark Results — Kysely (279 source files)

## 2026-04-08 Runs

Four configurations tested against the same Kysely codebase.

| 指标 | 旧版 (原 template) | v2 (batch 50) | v3 (纯存储层) | 原实验基线 |
|------|--------------|---------------|-----------------|------------|
| Duration | 1018s (17min) | **414s (7min)** | 812s (13.5min) | 1204s (20min) |
| Specs | 337 | 82 | 174 | 543 |
| Features | 18 | 16 | 16 | ~40 |
| Covered files | 278 (99.6%) | 276 (98.9%) | 260 (93.2%) | 279 (100%) |
| Spec distribution | 偏 contract | 偏 convention | 均匀 | — |

### Configuration Details

- **旧版**: 原始 template + `read_source_files` (max 10) + `get_repo_structure`
- **v2 (batch 50)**: 优化 template + `read_source_files` (max 50) + `read_directory`
- **v3 (纯存储层)**: 删除所有 scan tools，Claude 自己读文件，MCP 只做存储
- **原实验基线**: parent ShadowRepo 实验性 MCP server，2026-04-06 跑的

### Key Findings

1. **Specs 数量 ≈ f(LLM thinking time)** — 时间和 spec 数量近似线性关系
2. **Coverage 稳定在 93-100%** — 所有配置都能发现大部分文件
3. **500+ specs 信息密度过低** — 原实验的 543 specs 说明 spec 粒度太细，很多是 trivial 的"what"而非"why"
4. **~150-200 高质量 specs 是更合理的目标** — v3 的 174 specs 分布均匀，质量更高
5. **纯存储层架构正确** — 删除 scan tools 后 Claude 自主读文件，效果不差反而更灵活

## 2026-04-08 Remix Baseline

| Metric | Value |
|--------|-------|
| Repo | remix-run/remix v3 (666 files, 40 packages) |
| Duration | 608s (10 min) |
| Specs | 146 |
| Features | 24 |
| Covered files | 127 |

### Key Spec Evaluation (63 ground truth specs, two-phase eval)

| Verdict | Count | % |
|---------|-------|---|
| HIT | 46 | 73% |
| NEAR-HIT | 9 | 14% |
| MISS | 8 | 13% |

### Hit Rate by Layer

| Layer | Hit Rate | Notes |
|-------|----------|-------|
| L1: Design philosophy | 8/8 (100%) | 从 README 提取完美 |
| L1: Package roles | 9/10 (90%) | |
| L1: Coding conventions | 4/6 (67%) | 没读 AGENTS.md |
| L2: Implementation patterns | 10/20 (50%) | 深层算法/架构细节难提取 |
| L3: Business logic | 15/19 (79%) | Auth/session/security 覆盖好 |

### MISS Pattern
- Coding conventions (2): 需要读 AGENTS.md
- Deep implementation (4): 状态机、算法、内部分层
- Design decision (1): 自建 JSX runtime
- Absence-of-feature (1): "不内置 X" 难从代码提取

详细报告: benchmark/results/remix-baseline-20260408/eval-report.md
