# 技术栈 + 项目结构

## 技术栈

| 层面 | 选择 | 理由 |
|------|------|------|
| 载体 | Claude Code Skills | 透明、交互、无需 server |
| 存储 | JSON files (.shadowrepo/) | Git 可 diff，零依赖 |
| Dashboard | HTML + JS | 静态文件，直接打开 |
| 代码读取 | Claude 原生工具 | Read/Glob/Grep，不需要自己实现 |
| Git 操作 | Claude Bash tool | git diff/log/blame，按需调用 |

## 架构：三层自然语言编程系统

| Layer | Purpose | Analogy | Location |
|-------|---------|---------|----------|
| **Identity** (stdlib/) | 方法论、质量规则、能力定义 | 标准库 | `stdlib/*.md` |
| **Action** (SKILL.md) | 运行时工作流、控制流、交互 | 应用程序 | `{skill}/SKILL.md` |
| **Contract** (contracts/) | 模块间 JSON schema | 类型系统 | `contracts/*.md` |

核心 ideology：**Skill 是软件，AI 是 OS。** 不需要自己写解析器或 dispatcher。

## 项目结构

```
.claude/skills/shadowrepo/
├── SKILL.md                     # 入口 + 路由
├── build/SKILL.md               # 冷启动：扫描 → 建图
├── check/SKILL.md               # 代码-spec drift 检测
├── update/SKILL.md              # check → scoped rebuild
├── render/SKILL.md              # 从 spec 数据生成文档
├── preview/SKILL.md             # 影响评估（v0.2）
├── help/SKILL.md                # 展示能力
├── stdlib/                      # 共享模块
│   ├── recursion-engine.md      # 统一递归步骤
│   ├── methodology.md           # 提取方法论（核心 IP）
│   ├── data-model.md            # Spec, Feature, Anchor, Relation
│   ├── quality-gates.md         # 密度、覆盖率、置信度校验
│   ├── git-operations.md        # Git 操作 + fallback 链
│   ├── file-discovery.md        # 文件分类、ignore 规则
│   └── error-handling.md        # 逐步优雅降级
└── contracts/                   # 数据契约
    ├── scope.md                 # 递归输入
    ├── spec.md                  # Spec JSON schema
    ├── feature.md               # Feature JSON schema
    ├── merge-result.md          # Agent 输出
    ├── check-result.md          # Drift 报告
    └── render-output.md         # 文档输出
```

## .shadowrepo/ 数据结构（目标 repo 中生成）

```
target-repo/
└── .shadowrepo/
    ├── features.json           # Feature 树
    ├── specs.json              # Spec 图（所有 specs）
    ├── coverage.json           # 文件覆盖率
    ├── meta.json               # Repo 元信息 + 最近扫描时间
    └── .tmp/                   # 递归 agent 临时文件（执行后清理）
```

## 执行模型（ADR-027）

统一递归：每层做同样的事 — 感知 → 理解 → 提取 → 拆分 → 递归 → 合并。
没有「阶段」概念。Feature 树在过程中浮现。并发通过结构消除（每个 agent 写自己的 temp JSON）。

## Skill 设计原则

1. **每个 skill 独立注册** — 各自有 SKILL.md，通过 description 让 AI dispatch
2. **共享资源通过 stdlib/** — 各 skill 按需加载，控制 context 消耗
3. **Skill 不调用外部服务** — 只用 Claude 原生工具
4. **交互式** — 关键决策点让用户确认
5. **幂等** — 重复执行 build 得到相同结果

## Phase 2 预留

- Preview skill（feature PRD → 影响分析）
- Dashboard HTML 可视化
- Skill 分发机制（#3）
- Self-evolving skills（#1）
- 多 repo 支持
- CI 集成（PR 时自动 check）

---

_Origin: ADR-026 + ADR-027 (Recursive Architecture)_
