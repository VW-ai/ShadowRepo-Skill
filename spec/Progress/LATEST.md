# LATEST — 最近动态

## Active Work

| 任务 | 状态 | 关联文件 |
|------|------|----------|
| Context OS 搭建 | **Done** | CLAUDE.md, spec/ 全部 |
| Batch 0: Scaffold | **In Progress** | package.json, tsconfig, .gitignore, bin/ |
| Batch 1-5: 代码实现 | Planned | spec/Todo.md |

## 2026-04-07 — 项目创建 + Context OS

- **新 repo 创建**: ShadowRepo-MCP，从零实现 MCP-first 架构
- **背景**: parent ShadowRepo 的 MCP-first 实验验证通过（Kysely: 543 specs / 100% coverage / 300 LOC vs 15k LOC pipeline），决定 pivot（ADR-024）
- **Context OS 搭建完成**:
  - CLAUDE.md（54 行）— 项目入口
  - spec/Core/: Product.md + Technical.md + Regulation.md
  - spec/Schema/Types.md — Spec, Feature, Anchor, Relation 类型定义
  - spec/Decisions/ADR-024.md — MCP-First pivot 摘要
  - spec/Todo.md — 6 batch 实现计划
- **设计决策**（via approved plan）:
  - 简化 types：保留 anchors + relations，砍团队/协作字段
  - tree-sitter Phase 2，v0.1 纯 fs 扫描
  - context/ submodule → parent ShadowRepo
  - Phase 1: 8 MCP tools
- **Scaffold 部分完成**: package.json, tsconfig, .gitignore, vitest.config.ts, bin/

## Next

- 完成 Batch 0: submodule setup + pnpm install
- Batch 1: types.ts + config.ts
- Batch 2-5: 按 Todo.md 并行执行
