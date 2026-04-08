# Schema — 核心类型定义

## 设计原则

保留 parent ShadowRepo 的核心数据模型（Anchor, Relation），砍掉 Claude Code 不填的团队/协作字段。JSON blob 存储，schema evolution 无需 migration。

## Spec

```typescript
interface Spec {
  // 核心标识
  spec_id: string;              // format: feature_slug/type/short_description
  feature_name: string;         // 所属 Feature 名称

  // 语义内容
  type: SpecType;               // 'intent' | 'decision' | 'constraint' | 'contract' | 'convention' | 'context'
  summary: string;              // 一句话描述
  detail?: string;              // 扩展说明
  evidence?: string;            // 代码位置或推理依据

  // 代码锚定
  anchors: Anchor[];            // 关联的代码位置

  // 关系
  relations: Relation[];        // 与其他 spec 的关系

  // 质量信号
  confidence: number;           // 0.0 - 1.0
  provenance: Provenance;       // 来源: 'code_scan' | 'documentation' | 'git_history'
  state: SpecState;             // 'active' | 'stale'

  // 时间
  created_at: string;           // ISO8601
  updated_at: string;           // ISO8601
}
```

## Anchor

```typescript
interface Anchor {
  file: string;                 // 相对路径（必填）
  symbols?: string[];           // 关联 symbol 名（Phase 2: tree-sitter）
  line_range?: [number, number]; // 行范围（Phase 2）
  version_hash?: string;        // git hash（增量更新用）
}
```

## Relation

```typescript
type RelationType = 'depends_on' | 'conflicts_with' | 'supersedes' | 'relates_to';

interface Relation {
  type: RelationType;
  target_spec_id: string;
  strength?: 'hard' | 'soft';   // 仅 depends_on
  description?: string;
}
```

## Feature

```typescript
type FeatureType = 'business' | 'platform' | 'cross-cutting';

interface Feature {
  feature_id: string;           // kebab-case slug
  name: string;                 // 人类可读名称
  type: FeatureType;
  description: string;          // 一句话描述
  key_files: string[];          // 实现文件列表
  parent?: string;              // 父 feature_id（树结构）
}
```

## Enums

```typescript
type SpecType = 'intent' | 'decision' | 'constraint' | 'contract' | 'convention' | 'context';
type SpecState = 'active' | 'stale';
type Provenance = 'code_scan' | 'documentation' | 'git_history';
```

## 砍掉的字段（vs parent SpecObject）

| 字段 | 原因 |
|------|------|
| decided_by, team, created_by | 团队协作字段，SaaS 阶段才用 |
| branch, room | 多分支/Feature Room，SaaS 范畴 |
| confirmed_at, stale_since | 用 state 字段替代 |
| indexing.priority/layer/tags | Claude Code 不产出 |
| provenance 三字段结构 | 简化为单 string enum |

---

_Origin: parent types/src/spec.ts, anchor.ts, edge.ts, feature.ts — distill for MCP-first_
