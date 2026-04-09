# 开发约束（Regulation）

> 每条规则都是硬约束。AI 读了能直接遵守，不需要人类解释。

## 文档规范

- **先更新文档再改代码。** 设计变更必须先更新 spec/，再写实现。
- **代码变更后更新关联文档。** 每次 commit 后检查 spec/ 是否需要同步。
- **每个文件 <= 150 行。** 超过则拆分。拆分后更新上级 Meta.md。
- **每个新文件夹必须有 Meta.md。**

## Skill 规范

- **每个 skill 是独立的 .md 文件**，放在 `skills/` 目录。
- **Skill 只用 Claude 原生工具** — Read/Glob/Grep/Bash/Write。不引入外部依赖。
- **Skill 必须是交互式的** — 关键决策点让用户确认，不自行假设。
- **Skill 输出写入 `.shadowrepo/`** — JSON 格式，git 可 diff。

## 数据规范

- **Spec 是原子单元。** 所有 grouping（Feature）都是对 Specs 的聚合。
- **Feature 必须形成树形结构** — product = root，不允许 flat list。
- **Spec 密度目标 ~150-200 条** per medium repo。质量优先，不追求数量。
- **JSON 是唯一存储格式。** 不用 SQLite，除非证明 JSON 不够用。

## Git 工作流

- **分支策略**: feature branch → PR → main
- **Commit message**: `type(scope): description`，type = feat/fix/docs/refactor/test

## Dashboard 规范

- **只读视图** — dashboard 不修改 `.shadowrepo/` 数据
- **纯静态** — HTML/JS，不需要 build step 或 server
- **数据流单向** — skill 写 → dashboard 读

---

_Origin: ADR-026 (Skill Suite Pivot)，去掉了 MCP/TypeScript/SQLite/测试相关约束_
