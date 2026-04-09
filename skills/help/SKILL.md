---
name: shadowrepo-help
description: >
  Show all ShadowRepo capabilities and usage. Use when: "shadowrepo help",
  "what can shadowrepo do", "how to use shadowrepo".
allowed-tools: Read
---

# ShadowRepo Help

Display capabilities and usage instructions.

## Output

```
ShadowRepo — Semantic Code Knowledge Graph

Commands:
  /shadowrepo build     Cold-start: scan repo, build feature tree + spec graph
  /shadowrepo check     Detect drift between code and specs
  /shadowrepo update    Resolve drift: re-extract affected specs
  /shadowrepo render    Generate docs from spec data
  /shadowrepo preview   Impact assessment for planned changes (coming soon)
  /shadowrepo help      Show this help

What it produces:
  .shadowrepo/
  ├── features.json     Feature tree (product → sub-features)
  ├── specs.json        Semantic specs (the WHY behind code)
  ├── coverage.json     Which files have specs, which don't
  └── meta.json         Repo metadata + last scan info

Typical workflow:
  1. /shadowrepo build        — first time setup
  2. ... write code ...
  3. /shadowrepo check        — see what specs drifted
  4. /shadowrepo update       — fix drifted specs
  5. /shadowrepo render       — generate docs for your team
```
