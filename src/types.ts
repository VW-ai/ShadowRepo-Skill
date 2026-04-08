/**
 * Shadow Repo — Core Type Definitions
 *
 * Simplified from parent repo: keeps anchors[] + relations[] data model,
 * drops team/actor/branch/room/collaboration fields.
 */

// ── Anchor ─────────────────────────────────────────────────

export interface Anchor {
  file: string;
  symbols?: string[];
  line_range?: [number, number];
}

// ── Relation ───────────────────────────────────────────────

export type RelationType =
  | 'depends_on'
  | 'conflicts_with'
  | 'supersedes'
  | 'relates_to';

export interface Relation {
  type: RelationType;
  target_spec_id: string;
  description?: string;
}

// ── Spec ───────────────────────────────────────────────────

export type SpecType =
  | 'intent'
  | 'decision'
  | 'constraint'
  | 'contract'
  | 'convention'
  | 'change'
  | 'context';

export type SpecState =
  | 'draft'
  | 'active'
  | 'stale'
  | 'superseded'
  | 'archived';

export interface Spec {
  spec_id: string;
  feature_name: string;
  type: SpecType;
  summary: string;
  detail?: string;
  anchors: Anchor[];
  relations: Relation[];
  confidence: number;
  state: SpecState;
  provenance: string;
  created_at: string;
  updated_at: string;
}

// ── Feature ────────────────────────────────────────────────

export type FeatureType = 'business' | 'platform' | 'cross-cutting';

export interface Feature {
  feature_id: string;
  name: string;
  type: FeatureType;
  description: string;
  key_files: string[];
  parent?: string;
}
