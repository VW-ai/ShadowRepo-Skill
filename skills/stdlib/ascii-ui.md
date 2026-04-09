# ASCII UI

Output templates for all skills. Use box-drawing characters, progress bars, and tree connectors for a polished terminal experience.

Always output these formats using code blocks so they render with monospace alignment.

---

## Build — Completion Report

```
╔══════════════════════════════════════════════════════╗
║  ◆ ShadowRepo Build Complete                        ║
╠══════════════════════════════════════════════════════╣
║                                                      ║
║  Repository:  kysely                                 ║
║  Built at:    2026-04-08 14:32:00                    ║
║                                                      ║
║  ┌─ Features ──────────────────────────────────────┐ ║
║  │  12 features (8 root, 4 sub-features)           │ ║
║  │  8 business · 3 platform · 1 cross-cutting      │ ║
║  └─────────────────────────────────────────────────┘ ║
║                                                      ║
║  ┌─ Specs ─────────────────────────────────────────┐ ║
║  │  187 specs                                      │ ║
║  │  intent 42 │ decision 28 │ constraint 31        │ ║
║  │  contract 24 │ convention 35 │ context 18       │ ║
║  │  change 9                                       │ ║
║  └─────────────────────────────────────────────────┘ ║
║                                                      ║
║  ┌─ Coverage ──────────────────────────────────────┐ ║
║  │  ████████████████████░░░░ 87%  (243/279 files)  │ ║
║  └─────────────────────────────────────────────────┘ ║
║                                                      ║
║  → Written to .shadowrepo/                           ║
╚══════════════════════════════════════════════════════╝
```

## Build — Progress (between recursive stages)

```
◆ ShadowRepo Build — kysely
  ├─ ✓ Sense     279 files discovered (214 source, 38 doc, 27 config)
  ├─ ✓ Understand  12 features proposed
  ├─ ◌ Extract   ██████████░░░░░░░░░░ 48%  (103/214 files)
  │   ├─ ✓ query-builder     38 specs
  │   ├─ ✓ dialect-support   22 specs
  │   ├─ ● schema-mgmt       processing...
  │   └─ ◌ plugin-system     queued
  └─ ◌ Merge     waiting
```

## Check — Drift Report

```
╔══════════════════════════════════════════════════════╗
║  ◆ ShadowRepo Check                                 ║
║    abc1234..HEAD (14 commits)                        ║
╠══════════════════════════════════════════════════════╣
║                                                      ║
║  Files:  8 modified · 3 added · 1 deleted            ║
║  Specs:  5 affected · 3 new gaps                     ║
║                                                      ║
║  ┌─ Drifts ────────────────────────────────────────┐ ║
║  │                                                  │ ║
║  │  ▲ HIGH                                          │ ║
║  │  │ query-builder/contract/promise-return         │ ║
║  │  │ → select-query-builder.ts modified            │ ║
║  │  │ query-builder/constraint/immutable-builder    │ ║
║  │  │ → builder.ts modified                         │ ║
║  │  │                                               │ ║
║  │  ■ MEDIUM                                        │ ║
║  │  │ dialect/decision/sqlite-default               │ ║
║  │  │ → dialect-config.ts modified                  │ ║
║  │  │                                               │ ║
║  │  ● LOW                                           │ ║
║  │  │ logging/convention/structured-json            │ ║
║  │  │ → logger.ts modified                          │ ║
║  │  │ auth/context/legacy-session-format            │ ║
║  │  │ → session.ts deleted (anchor orphaned)        │ ║
║  │                                                  │ ║
║  └──────────────────────────────────────────────────┘ ║
║                                                      ║
║  ┌─ New Gaps ──────────────────────────────────────┐ ║
║  │  src/plugins/new-cache-plugin.ts                 │ ║
║  │  src/plugins/cache-config.ts                     │ ║
║  │  src/utils/retry-helper.ts                       │ ║
║  └──────────────────────────────────────────────────┘ ║
║                                                      ║
║  → Run /shadowrepo update to resolve                 ║
╚══════════════════════════════════════════════════════╝
```

## Check — No Drift

```
╔══════════════════════════════════════════════════════╗
║  ◆ ShadowRepo Check                                 ║
║    abc1234..HEAD (3 commits)                         ║
╠══════════════════════════════════════════════════════╣
║                                                      ║
║  ✓ No drift detected. ShadowRepo is up to date.     ║
║                                                      ║
╚══════════════════════════════════════════════════════╝
```

## Update — Completion Report

```
╔══════════════════════════════════════════════════════╗
║  ◆ ShadowRepo Update Complete                       ║
╠══════════════════════════════════════════════════════╣
║                                                      ║
║  Resolved 5 drifts:                                  ║
║    ✓ 3 specs re-extracted                            ║
║    ✓ 1 anchor updated (rename)                       ║
║    ✓ 1 spec marked stale (file deleted)              ║
║                                                      ║
║  New from 3 gap files:                               ║
║    + 4 new specs added                               ║
║                                                      ║
║  ┌─ Summary ───────────────────────────────────────┐ ║
║  │  Specs:     191 total (190 active, 1 stale)     │ ║
║  │  Coverage:  ████████████████████████░ 93%        │ ║
║  └─────────────────────────────────────────────────┘ ║
║                                                      ║
║  → .shadowrepo/ updated                              ║
╚══════════════════════════════════════════════════════╝
```

## Feature Tree Visualization

```
◆ Feature Tree — kysely

  kysely (root)
  │
  ├─■ query-builder          business   38 specs  52 files
  │  ├── select-query        business   12 specs  14 files
  │  ├── insert-query        business    8 specs  11 files
  │  └── delete-query        business    6 specs   9 files
  │
  ├─■ dialect-support        platform   22 specs  31 files
  │  ├── postgres-dialect    platform    9 specs  12 files
  │  ├── mysql-dialect       platform    7 specs  10 files
  │  └── sqlite-dialect      platform    6 specs   9 files
  │
  ├─■ schema-mgmt            business   19 specs  24 files
  │
  ├─■ plugin-system          platform   14 specs  18 files
  │
  ├─■ migration-engine       business   11 specs  15 files
  │
  ├─■ type-system            platform   16 specs  22 files
  │
  ├─◇ error-handling         cross-cut  8 specs
  │
  └─◇ naming-conventions     cross-cut  5 specs

  Legend: ■ owns files  ◇ cross-cutting (patterns only)
```

## Help Screen

```
╔══════════════════════════════════════════════════════╗
║  ◆ ShadowRepo                                       ║
║    Semantic Code Knowledge Graph                     ║
╠══════════════════════════════════════════════════════╣
║                                                      ║
║  Commands:                                           ║
║                                                      ║
║    /shadowrepo build     Scan repo, build spec graph ║
║    /shadowrepo check     Detect code-spec drift      ║
║    /shadowrepo update    Resolve drifted specs        ║
║    /shadowrepo render    Generate docs from specs     ║
║    /shadowrepo preview   Impact assessment (soon)     ║
║    /shadowrepo help      Show this screen             ║
║                                                      ║
║  Output:                                             ║
║                                                      ║
║    .shadowrepo/                                      ║
║    ├── features.json    Feature tree                 ║
║    ├── specs.json       Semantic specs (the WHY)     ║
║    ├── coverage.json    File coverage map            ║
║    └── meta.json        Repo metadata                ║
║                                                      ║
║  Workflow:                                           ║
║                                                      ║
║    build → code → check → update → render            ║
║                                                      ║
╚══════════════════════════════════════════════════════╝
```

## Conventions

- `◆` — ShadowRepo branding mark
- `✓` — completed / success
- `●` — in progress
- `◌` — queued / pending
- `▲` — high severity
- `■` — medium severity / owns files
- `●` — low severity
- `◇` — cross-cutting feature
- `█░` — progress bar (filled / empty)
- Box drawing: `╔╗╚╝║═` for outer frame, `┌┐└┘│─` for inner sections
- Always wrap in code blocks for monospace alignment
