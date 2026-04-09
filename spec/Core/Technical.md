# 技术栈 + 项目结构

## 技术栈

| 层面 | 选择 | 理由 |
|------|------|------|
| 载体 | Claude Code Skills | 透明、交互、无需 server |
| 存储 | JSON files (.shadowrepo/) | Git 可 diff，零依赖 |
| Dashboard | HTML + JS | 静态文件，直接打开 |
| 代码读取 | Claude 原生工具 | Read/Glob/Grep，不需要自己实现 |
| Git 操作 | Claude Bash tool | git diff/log/blame，按需调用 |

## 项目结构

```
shadowrepo/
├── skills/                    # Claude Code Skills
│   ├── build.md               # 构建 spec 图 + feature 树
│   ├── detect.md              # 代码-spec drift detection
│   ├── update.md              # 根据 drift 更新 shadowRepo
│   └── render.md              # 从 spec 数据生成文档
├── dashboard/                 # HTML 只读可视化
│   └── index.html             # 读 .shadowrepo/ JSON 渲染
├── spec/                      # 项目设计文档
├── context/                   # Parent ShadowRepo（submodule，参考）
└── CLAUDE.md
```

## .shadowrepo/ 数据结构（目标 repo 中生成）

```
target-repo/
└── .shadowrepo/
    ├── features.json           # Feature 树
    ├── specs.json              # Spec 图（所有 specs）
    ├── coverage.json           # 文件覆盖率
    ├── meta.json               # Repo 元信息 + 最近扫描时间
    └── snapshots/              # 历史快照（可选）
```

## Skill 设计原则

1. **每个 skill 是一个 .md 文件** — 包含 methodology prompt + 质量规则 + 交互流程
2. **Skill 不调用外部服务** — 只用 Claude 原生工具（Read/Glob/Grep/Bash/Write）
3. **交互式** — skill 可以问用户问题、展示中间结果、让用户引导方向
4. **幂等** — 重复执行 build 应该得到相同结果
5. **增量** — detect/update 只处理变更部分

## Dashboard 设计原则

- **只读** — 不修改 .shadowrepo/ 数据
- **静态** — 纯 HTML/JS，直接用浏览器打开
- **面向非工程师** — PM、设计师能看懂 feature 树和 spec 覆盖率
- **数据流单向** — skill 写 JSON → dashboard 读 JSON 渲染

## Phase 2 预留

- Preview skill（feature PRD → 影响分析）
- Dashboard 增强（时间线、diff 可视化）
- 多 repo 支持
- CI 集成（PR 时自动 detect）

---

_Origin: ADR-026 (Skill Suite Pivot)_
