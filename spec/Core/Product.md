# ShadowRepo — 产品定义

## 一句话

**Claude Code Skill Suite** — 扫描代码仓库，构建结构化语义知识图（feature 树 + spec 图），让人和 AI 都能感知代码背后的 why。

## 要解决的问题

代码背后的决策（为什么用 JWT？为什么这样写？）散落在 PR 讨论、commit message、注释里。AI 可以读代码，但**人**看不到全貌。ShadowRepo 让非工程师也能通过 dashboard 理解代码结构和变化。

## 核心原则

1. **Human-First, AI-Powered**: 第一价值是让人感知代码。AI 是手段，不是目的。
2. **Transparency**: 每一步操作用户都能看到、介入、引导。
3. **Accuracy Over Coverage**: 宁可少提取，也不给错误 context。~150-200 高质量 specs per medium repo。

## 产品形态

**一组 Claude Code Skills**，每个 skill 对应一个核心能力：

| # | Skill | 方向 | 用户场景 |
|---|-------|------|----------|
| 1 | **Build** | 建图 | "帮我扫描这个项目，构建 shadowRepo" |
| 2 | **Detect** | 感知 | "最近的代码变更影响了哪些 spec？" |
| 3 | **Update** | 同步 | "根据 drift 更新 shadowRepo" |
| 4 | **Render** | 输出 | "给新人生成一份 onboarding guide" |
| 5 | **Preview** | 预演 | "这个 feature PRD 会影响哪些现有模块？"（future） |

### 10x 时刻

```
用户: /shadowrepo build
→ Claude 扫描代码 + 文档 + git 历史
→ 构建 feature 树 + spec 图，写入 .shadowrepo/
→ "完成。12 features, 87 specs, 覆盖 94% 文件"

用户: /shadowrepo detect
→ "检测到 8 个 spec drift：3 个 contract 变更，5 个 intent 偏移"
→ 逐条展示变更内容 + 影响范围
→ 用户选择更新或跳过

PM 打开 dashboard:
→ 看到 feature 树、spec 覆盖率、最近变更
→ 不用问工程师 "这块代码干嘛的"
```

## 存储

- `.shadowrepo/` 目录，JSON 文件
- Git 可 diff，零依赖
- Skill 直接读写，不需要 server 进程

## Dashboard

- HTML 只读视图，读 `.shadowrepo/` JSON 渲染
- 数据流单向：skill 写 → dashboard 读
- 面向非工程师：PM、设计师、新人

## 产品范围

### v0.1 包含

| 能力 | 说明 |
|------|------|
| Build skill | 从代码提取 spec 图 + feature 树 |
| Detect skill | 代码-spec drift detection |
| Update skill | 根据 drift 更新 .shadowrepo/ |
| Render skill | 从 spec 数据生成文档 |
| JSON 存储 | .shadowrepo/ 结构化数据 |
| Dashboard | HTML 只读可视化 |

### 不包含（v0.1）

| 能力 | 原因 |
|------|------|
| Preview skill | v0.2，依赖 build + detect 成熟 |
| 多 repo | v0.1 单 repo |
| 实时监听 | Skill 按需执行，不需要 watch mode |

## 成功标准

| 指标 | 目标 | 说明 |
|------|------|------|
| Spec 密度 | 150-200 条 | 中等 repo，高质量 why |
| Feature 树 | 完整树形 | product=root，不是 flat list |
| Drift 检测 | < 30s | 增量 diff，秒级完成 |
| 非工程师可用 | Dashboard | PM 能独立看懂 |

---

_Origin: ADR-024 → ADR-026 (Skill Suite Pivot)_
