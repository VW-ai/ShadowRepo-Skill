# ShadowRepo

Claude Code skills that build a semantic knowledge graph from your codebase — the **why** behind code, not the what.

Scan a repo, extract structured specs (decisions, constraints, contracts, conventions), organize them into a feature tree, and detect when code drifts from those specs.

## Install

```bash
git clone https://github.com/VW-ai/ShadowRepo-Skill.git
cd ShadowRepo-Skill
./install.sh
```

Requires [gum](https://github.com/charmbracelet/gum) for pretty output (optional, falls back to plain text).

## Usage

```
/shadowrepo-build      Scan repo, build feature tree + spec graph
/shadowrepo-check      Detect code-spec drift
/shadowrepo-update     Fix drifted specs
/shadowrepo-render     Generate docs from specs
/shadowrepo-help       Show all commands
```

### Typical workflow

```
/shadowrepo-build        ← first time
  ... write code ...
/shadowrepo-check        ← what drifted?
/shadowrepo-update       ← fix it
/shadowrepo-render       ← docs for your team
```

## What it produces

```
.shadowrepo/
├── features.json     Feature tree (product → sub-features)
├── specs.json        Semantic specs (why, not what)
├── coverage.json     Which files have specs
└── meta.json         Repo metadata
```

## Example output

Real output from a social media monitoring pipeline project:

**Feature tree** (features.json):
```json
{
  "feature_id": "pipeline",
  "name": "Filtering Pipeline",
  "type": "business",
  "description": "5-stage information filtering from social media firehose",
  "key_files": ["src/pipeline/orchestrator.py"],
  "parent": null
}
{
  "feature_id": "pipeline/s2-embedding",
  "name": "Semantic Retrieval",
  "type": "business",
  "description": "Cosine similarity via text-embedding-3-small",
  "key_files": ["src/pipeline/s2_embedding.py"],
  "parent": "pipeline"
}
```

**Spec** (specs.json):
```json
{
  "spec_id": "pipeline/decision/recall-funnel-precision-at-s4",
  "feature_name": "pipeline",
  "type": "decision",
  "summary": "S1-S3 optimize for recall (don't lose relevant posts), S4 optimizes for precision (remove false positives).",
  "confidence": 0.9,
  "anchors": [
    { "file": "src/pipeline/s3_triage.py", "symbols": ["triage"] },
    { "file": "src/pipeline/s4_review.py", "symbols": ["review"] }
  ],
  "relations": [
    { "type": "depends_on", "target_spec_id": "core-ai/intent/litellm-abstraction" }
  ]
}
```

Every spec belongs to a feature (via `spec_id` prefix and `feature_name` field). A feature owns files, specs explain why those files exist.

```
pipeline (feature)
├── pipeline/decision/recall-funnel-precision-at-s4
├── pipeline/intent/multi-stage-filtering
└── pipeline/constraint/5s-timeout-per-stage

pipeline/s2-embedding (sub-feature)
└── pipeline/s2-embedding/decision/drop-keyword-faiss
```

A good spec captures **why** (recall funnel because early stages shouldn't lose posts), not **what** (pipeline has 5 stages).

## How it works

No server, no dependencies, no scaffolding. Skills are natural language programs that Claude executes using its native tools (Read, Grep, Glob, Bash, Write).

Three layers:

| Layer | What | Where |
|-------|------|-------|
| **stdlib** | Extraction methodology, data model, quality gates | `skills/stdlib/` |
| **skills** | Workflow logic per command | `skills/{cmd}/SKILL.md` |
| **contracts** | JSON schemas between modules | `skills/contracts/` |

Core execution is recursive (ADR-027): sense → understand → extract → split → recurse → merge. Feature tree emerges bottom-up. Parallel agents write temp JSON, synthesizer merges.

## Uninstall

```bash
./install.sh remove
```
