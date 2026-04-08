/**
 * SQLite schema for the Shadow Repo spec store.
 *
 * Hybrid design: denormalized columns for indexed queries,
 * JSON `data` blob for full object retrieval.
 */

export const SCHEMA_VERSION = 1;

export const SCHEMA_DDL = `
-- Schema versioning
CREATE TABLE IF NOT EXISTS _schema_version (
  version    INTEGER NOT NULL,
  applied_at TEXT    DEFAULT (datetime('now'))
);

-- Specs: core knowledge units
CREATE TABLE IF NOT EXISTS specs (
  spec_id      TEXT    PRIMARY KEY,
  feature_name TEXT    NOT NULL,
  type         TEXT    NOT NULL,
  state        TEXT    NOT NULL DEFAULT 'active',
  confidence   REAL    NOT NULL DEFAULT 0.7,
  created_at   TEXT    NOT NULL,
  updated_at   TEXT    NOT NULL,
  data         TEXT    NOT NULL
);

-- Anchor file paths (many-to-many between specs and files)
CREATE TABLE IF NOT EXISTS spec_files (
  spec_id   TEXT NOT NULL,
  file_path TEXT NOT NULL,
  PRIMARY KEY (spec_id, file_path)
);

-- Relations between specs
CREATE TABLE IF NOT EXISTS spec_relations (
  source_spec_id TEXT NOT NULL,
  target_spec_id TEXT NOT NULL,
  type           TEXT NOT NULL,
  description    TEXT,
  PRIMARY KEY (source_spec_id, target_spec_id, type)
);

-- Features: logical groupings of specs
CREATE TABLE IF NOT EXISTS features (
  feature_id  TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT NOT NULL,
  description TEXT NOT NULL,
  parent      TEXT,
  data        TEXT NOT NULL
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_spec_files_path     ON spec_files(file_path);
CREATE INDEX IF NOT EXISTS idx_specs_feature        ON specs(feature_name);
CREATE INDEX IF NOT EXISTS idx_specs_type           ON specs(type);
CREATE INDEX IF NOT EXISTS idx_specs_state          ON specs(state);
CREATE INDEX IF NOT EXISTS idx_spec_relations_target ON spec_relations(target_spec_id);
CREATE INDEX IF NOT EXISTS idx_features_type        ON features(type);
`;
