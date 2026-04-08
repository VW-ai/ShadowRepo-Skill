# ShadowRepo-MCP

> MCP server — 扫描代码仓库，自动蒸馏结构化语义知识（代码背后的 why），通过 MCP tools 注入给 Claude Code。
>
> 前身 ShadowRepo 的 MCP-first 架构 pivot（ADR-024）。300 LOC 实验验证 = 15k LOC pipeline 同等质量。

## 技术栈

- **语言**: TypeScript (strict mode)
- **运行时**: Node.js >= 20
- **存储**: SQLite (better-sqlite3)
- **协议**: MCP SDK (@modelcontextprotocol/sdk)
- **测试**: Vitest
- **格式化**: Prettier + ESLint

## 当前阶段

v0.1 实现中。设计已完成、实验已验证（Kysely: 543 specs / 100% coverage）。

## 铁律

**先读 Spec，再写代码。** 详细 spec 在 `spec/` 目录。从 `spec/Meta.md` 开始导航。

## 开始工作

1. 读 `spec/Meta.md`（项目全貌路由）
2. 读 `spec/Core/Regulation.md`（开发硬约束）
3. 读 `spec/Progress/LATEST.md`（最近进展）
4. 读 `spec/Todo.md`（当前工作计划）
5. 按 Meta.md 的 Context Injection Guide 加载任务相关上下文

## 快速参考

| 路径 | 内容 |
|------|------|
| spec/Meta.md | 项目全貌路由 |
| spec/Core/Product.md | 产品定义 + MCP-first 用户场景 |
| spec/Core/Technical.md | 技术栈 + 项目结构 |
| spec/Core/Regulation.md | 开发硬约束 |
| spec/Decisions/ | 架构决策记录（ADR-024 起） |
| spec/Todo.md | 工作计划 + 延期任务 |
| spec/Progress/LATEST.md | 最近进展 |
| context/ | Parent ShadowRepo（submodule，纯参考） |

## 常用命令

```bash
pnpm install          # 安装依赖
pnpm build            # TypeScript 编译
pnpm test             # 运行测试
pnpm start            # 启动 MCP server（开发用）
```

## Parent Repo 参考

`context/` 目录是 ShadowRepo 的 git submodule，包含原始 spec、实验代码和历史 ADR。开发时可读取作为上下文，但不 import 任何代码。
