# ShadowRepo-MCP — 产品定义

## 一句话

**MCP server** — 扫描代码仓库，自动蒸馏结构化语义知识（代码背后的 why），通过 MCP tools 注入给 Claude Code。

## 要解决的问题

AI coding agents 能读代码，但看不见代码背后的决策。为什么用 JWT 而不是 session？为什么这个函数要这样写？这些 why 散落在 PR 讨论、commit message、代码注释里，AI agent 看不到。

ShadowRepo-MCP 作为 Claude Code 的 MCP server 运行，提供语义知识的存储和查询工具。Claude Code 在正常工作流中**自动调用**这些工具，**透明增强**自己的代码理解能力。

## 核心原则

1. **AI-First, Human-Auditable**: 第一消费者是 Claude Code。Specs 是结构化数据 + 置信度，但人也能读。
2. **Zero-Input Documentation**: 用户不需要写任何东西。Claude Code 自动从代码 + 文档 + git 历史中提取。
3. **Accuracy Over Coverage**: 宁可少提取，也不给 AI 错误 context。置信度是核心机制。

## 10x 时刻（MCP-first）

### 安装（一次性，30 秒）
```jsonc
// ~/.claude/settings.json
{ "mcpServers": { "shadowrepo": { "command": "npx", "args": ["-y", "@shadowrepo/mcp"] } } }
```

### 之后的日常（用户无感知）
```
用户: "帮我重构 src/query/builder.ts"

Claude Code（内部，用户看不见）:
  → 调 shadowrepo.query_specs(file: "src/query/builder.ts")
  → 拿到: contract "所有 query 方法必须返回 Promise"
          constraint "builder 是 immutable，每次返回新实例"
          intent "支持链式调用，对标 knex API 风格"
  → 重构时自动遵守这些约束

用户看到的: Claude Code 没犯低级错误。
```

**用户唯一的感知是：Claude Code 变得更懂我的代码了。**

## 产品范围

### 包含（v0.1 交付物）

| 能力 | 说明 |
|------|------|
| 代码扫描 | 文件发现 + 目录树 + README |
| 源码读取 | 批量读源码和文档 |
| Spec 存储 | SQLite 持久化 specs + features |
| MCP 查询 | 按 file/feature/type 查询 specs |
| 覆盖率追踪 | 哪些文件有 specs，哪些没有 |
| 增量检测 | git diff 找出变更文件 |
| 文档提取 | 从 README/ADR/CHANGELOG 提取知识 |
| npm 分发 | `npx @shadowrepo/mcp` 零安装 |

### 不包含

| 能力 | 原因 |
|------|------|
| tree-sitter symbol 分析 | Phase 2 |
| 智能查询（embedding 检索） | Claude Code 自己决定查什么 |
| VSCode 插件 | MCP 天然被 IDE 消费 |
| Web Dashboard | MCP 是唯一接口 |
| 多 repo | v0.1 单 repo |

## 成功标准（基于实验数据）

| 指标 | 目标 | 说明 |
|------|------|------|
| Spec 数量 | >= 500 | 中等 repo（~280 文件） |
| 覆盖率 | >= 90% | 有 spec 的文件占比 |
| MCP 响应时间 | < 500ms | query_specs 查询延迟 |
| 零配置使用 | 一行 JSON | settings.json 加一行即可 |
| 代码量 | < 3k LOC | 保持简洁 |

---

_Origin: ADR-024 (MCP-First Architecture Pivot) + parent ShadowRepo Product.md distill_
