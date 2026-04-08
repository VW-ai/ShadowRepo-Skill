# 技术栈 + 项目结构

## 技术栈

| 层面 | 选择 | 理由 |
|------|------|------|
| 语言 | TypeScript (strict) | 目标用户群最熟悉 |
| 运行时 | Node.js >= 20 | TypeScript 原生生态 |
| 存储 | SQLite (better-sqlite3) | 零配置，本地持久化 |
| 协议 | MCP SDK | AI Agent 标准协议 |
| 测试 | Vitest | 快速、TypeScript 原生 |
| 格式化 | Prettier + ESLint | 行业标准 |

## 项目结构

```
shadowrepo-mcp/
├── src/
│   ├── server.ts              # MCP bootstrap: CLI args → store → tools → transport
│   ├── config.ts              # 常量: SOURCE_EXTS, EXCLUDE_DIRS
│   ├── types.ts               # Spec, Feature, Anchor, Relation
│   ├── store/                 # SQLite 持久化
│   │   ├── spec-store.ts      # CRUD + batch + stats + coverage
│   │   └── schema.sql.ts      # DDL
│   ├── tools/                 # MCP tool handlers
│   │   ├── index.ts           # registerAllTools()
│   │   ├── scan.ts            # 扫描类 tools
│   │   ├── write.ts           # 写入类 tools
│   │   ├── query.ts           # 查询类 tools
│   │   └── coverage.ts        # 覆盖率 + 增量类 tools
│   └── code-intel/            # 代码分析（确定性，不用 LLM）
│       ├── file-discovery.ts  # .gitignore-aware file walker
│       └── git-ops.ts         # git diff, changed files
├── templates/
│   └── CLAUDE.md.template     # Distillation methodology prompt
├── bin/
│   └── shadowrepo-mcp.js      # npx entry point
├── context/                   # submodule → parent ShadowRepo
└── tests/
```

## MCP Tools (v0.1 — 8 tools)

### 扫描类
| Tool | Description |
|------|-------------|
| `get_repo_structure` | 文件列表 + 目录树 + README 摘要 |
| `read_source_files` | 批量读源码 (max 10) |
| `read_documents` | 读 README/CHANGELOG/docs/*.md/ADR |

### 写入类
| Tool | Description |
|------|-------------|
| `save_specs` | 保存 specs（含 anchors, relations, provenance） |
| `save_features` | 保存 feature taxonomy |

### 查询类
| Tool | Description |
|------|-------------|
| `query_specs` | 按 file/feature/type 查询 |

### 覆盖率 + 增量
| Tool | Description |
|------|-------------|
| `get_coverage_report` | 覆盖率统计 + 未覆盖文件列表 |
| `get_changed_files` | git diff 获取变更文件 |

## 运行方式

```bash
# 用户配置（一次性）
# ~/.claude/settings.json
{ "mcpServers": { "shadowrepo": { "command": "npx", "args": ["-y", "@shadowrepo/mcp"] } } }

# 开发调试
node dist/server.js /path/to/target-repo
```

MCP server 通过 stdio transport 与 Claude Code 通信。数据存储在目标 repo 的 `.shadowrepo/specs.db`。

## Phase 2 预留

- tree-sitter symbol extraction（code-intel 扩展）
- PageRank 文件重要性排序
- `get_file_context`, `get_feature_context` tools
- `get_stale_specs`, `mark_specs_stale` tools
- `.shadowrepo/config.json` 用户自定义配置

---

_Origin: ADR-024 + approved implementation plan_
