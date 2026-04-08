import Database from 'better-sqlite3';
import { SCHEMA_VERSION, SCHEMA_DDL } from './schema.sql.js';
import type { Spec, SpecType, Feature } from '../types.js';

type DatabaseType = InstanceType<typeof Database>;
type Statement = Database.Statement;
type Transaction<F extends (...params: any[]) => unknown> = Database.Transaction<F>;

export interface StoreStats {
  total_specs: number;
  total_features: number;
  covered_files: number;
  by_type: Record<string, number>;
  by_state: Record<string, number>;
  by_feature: Record<string, number>;
}

export class SpecStore {
  private db: DatabaseType;

  // ── Prepared statements ───────────────────────────────────
  private stmtUpsertSpec: Statement;
  private stmtDeleteSpecFiles: Statement;
  private stmtInsertSpecFile: Statement;
  private stmtDeleteSpecRelations: Statement;
  private stmtInsertSpecRelation: Statement;
  private stmtGetSpec: Statement;
  private stmtGetSpecsByFile: Statement;
  private stmtGetSpecsByFeature: Statement;
  private stmtGetSpecsByType: Statement;
  private stmtGetRelatedSpecIds: Statement;
  private stmtUpsertFeature: Statement;
  private stmtGetAllFeatures: Statement;
  private stmtGetCoveredFiles: Statement;
  private stmtCountSpecs: Statement;
  private stmtCountFeatures: Statement;
  private stmtCountCoveredFiles: Statement;
  private stmtCountByType: Statement;
  private stmtCountByState: Statement;
  private stmtCountByFeature: Statement;

  // ── Transactions ──────────────────────────────────────────
  private saveSpecTxn: Transaction<(spec: Spec) => void>;
  private saveSpecsTxn: Transaction<(specs: Spec[]) => void>;
  private saveFeaturesTxn: Transaction<(features: Feature[]) => void>;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.exec(SCHEMA_DDL);

    // Insert schema version if table is empty
    const row = this.db
      .prepare('SELECT COUNT(*) AS cnt FROM _schema_version')
      .get() as { cnt: number };
    if (row.cnt === 0) {
      this.db
        .prepare('INSERT INTO _schema_version (version) VALUES (?)')
        .run(SCHEMA_VERSION);
    }

    // ── Cache prepared statements ─────────────────────────

    this.stmtUpsertSpec = this.db.prepare(`
      INSERT INTO specs (spec_id, feature_name, type, state, confidence, created_at, updated_at, data)
      VALUES (
        @spec_id, @feature_name, @type, @state, @confidence,
        COALESCE((SELECT created_at FROM specs WHERE spec_id = @spec_id), @created_at),
        @updated_at, @data
      )
      ON CONFLICT(spec_id) DO UPDATE SET
        feature_name = excluded.feature_name,
        type         = excluded.type,
        state        = excluded.state,
        confidence   = excluded.confidence,
        created_at   = excluded.created_at,
        updated_at   = excluded.updated_at,
        data         = excluded.data
    `);

    this.stmtDeleteSpecFiles = this.db.prepare(
      'DELETE FROM spec_files WHERE spec_id = ?',
    );

    this.stmtInsertSpecFile = this.db.prepare(
      'INSERT OR IGNORE INTO spec_files (spec_id, file_path) VALUES (?, ?)',
    );

    this.stmtDeleteSpecRelations = this.db.prepare(
      'DELETE FROM spec_relations WHERE source_spec_id = ?',
    );

    this.stmtInsertSpecRelation = this.db.prepare(
      'INSERT OR IGNORE INTO spec_relations (source_spec_id, target_spec_id, type, description) VALUES (?, ?, ?, ?)',
    );

    this.stmtGetSpec = this.db.prepare(
      'SELECT data FROM specs WHERE spec_id = ?',
    );

    this.stmtGetSpecsByFile = this.db.prepare(`
      SELECT s.data FROM specs s
      INNER JOIN spec_files sf ON s.spec_id = sf.spec_id
      WHERE sf.file_path = ?
    `);

    this.stmtGetSpecsByFeature = this.db.prepare(
      'SELECT data FROM specs WHERE feature_name = ?',
    );

    this.stmtGetSpecsByType = this.db.prepare(
      'SELECT data FROM specs WHERE type = ?',
    );

    this.stmtGetRelatedSpecIds = this.db.prepare(`
      SELECT source_spec_id AS spec_id FROM spec_relations WHERE target_spec_id = ?
      UNION
      SELECT target_spec_id AS spec_id FROM spec_relations WHERE source_spec_id = ?
    `);

    this.stmtUpsertFeature = this.db.prepare(`
      INSERT OR REPLACE INTO features (feature_id, name, type, description, parent, data)
      VALUES (@feature_id, @name, @type, @description, @parent, @data)
    `);

    this.stmtGetAllFeatures = this.db.prepare('SELECT data FROM features');

    this.stmtGetCoveredFiles = this.db.prepare(
      'SELECT DISTINCT file_path FROM spec_files',
    );

    this.stmtCountSpecs = this.db.prepare(
      'SELECT COUNT(*) AS cnt FROM specs',
    );

    this.stmtCountFeatures = this.db.prepare(
      'SELECT COUNT(*) AS cnt FROM features',
    );

    this.stmtCountCoveredFiles = this.db.prepare(
      'SELECT COUNT(DISTINCT file_path) AS cnt FROM spec_files',
    );

    this.stmtCountByType = this.db.prepare(
      'SELECT type, COUNT(*) AS cnt FROM specs GROUP BY type',
    );

    this.stmtCountByState = this.db.prepare(
      'SELECT state, COUNT(*) AS cnt FROM specs GROUP BY state',
    );

    this.stmtCountByFeature = this.db.prepare(
      'SELECT feature_name, COUNT(*) AS cnt FROM specs GROUP BY feature_name',
    );

    // ── Build transactions ────────────────────────────────

    this.saveSpecTxn = this.db.transaction((spec: Spec) => {
      this.doSaveSpec(spec);
    });

    this.saveSpecsTxn = this.db.transaction((specs: Spec[]) => {
      for (const spec of specs) {
        this.doSaveSpec(spec);
      }
    });

    this.saveFeaturesTxn = this.db.transaction((features: Feature[]) => {
      for (const feature of features) {
        this.doSaveFeature(feature);
      }
    });
  }

  // ── Internal helpers ────────────────────────────────────

  private doSaveSpec(spec: Spec): void {
    const data = JSON.stringify(spec);

    this.stmtUpsertSpec.run({
      spec_id: spec.spec_id,
      feature_name: spec.feature_name,
      type: spec.type,
      state: spec.state,
      confidence: spec.confidence,
      created_at: spec.created_at,
      updated_at: spec.updated_at,
      data,
    });

    // Rebuild anchor file mappings
    this.stmtDeleteSpecFiles.run(spec.spec_id);
    const uniqueFiles = [...new Set(spec.anchors.map((a) => a.file))];
    for (const filePath of uniqueFiles) {
      this.stmtInsertSpecFile.run(spec.spec_id, filePath);
    }

    // Rebuild relations
    this.stmtDeleteSpecRelations.run(spec.spec_id);
    for (const rel of spec.relations) {
      this.stmtInsertSpecRelation.run(
        spec.spec_id,
        rel.target_spec_id,
        rel.type,
        rel.description ?? null,
      );
    }
  }

  private doSaveFeature(feature: Feature): void {
    this.stmtUpsertFeature.run({
      feature_id: feature.feature_id,
      name: feature.name,
      type: feature.type,
      description: feature.description,
      parent: feature.parent ?? null,
      data: JSON.stringify(feature),
    });
  }

  // ── Spec operations ─────────────────────────────────────

  saveSpec(spec: Spec): void {
    this.saveSpecTxn(spec);
  }

  saveSpecs(specs: Spec[]): void {
    this.saveSpecsTxn(specs);
  }

  getSpec(specId: string): Spec | null {
    const row = this.stmtGetSpec.get(specId) as { data: string } | undefined;
    return row ? (JSON.parse(row.data) as Spec) : null;
  }

  getSpecsByFile(filePath: string): Spec[] {
    const rows = this.stmtGetSpecsByFile.all(filePath) as { data: string }[];
    return rows.map((r) => JSON.parse(r.data) as Spec);
  }

  getSpecsByFeature(featureName: string): Spec[] {
    const rows = this.stmtGetSpecsByFeature.all(featureName) as { data: string }[];
    return rows.map((r) => JSON.parse(r.data) as Spec);
  }

  getSpecsByType(type: SpecType): Spec[] {
    const rows = this.stmtGetSpecsByType.all(type) as { data: string }[];
    return rows.map((r) => JSON.parse(r.data) as Spec);
  }

  getRelatedSpecs(specId: string): Spec[] {
    const idRows = this.stmtGetRelatedSpecIds.all(specId, specId) as { spec_id: string }[];
    const uniqueIds = [...new Set(idRows.map((r) => r.spec_id))];

    if (uniqueIds.length === 0) return [];

    const placeholders = uniqueIds.map(() => '?').join(', ');
    const stmt = this.db.prepare(
      `SELECT data FROM specs WHERE spec_id IN (${placeholders})`,
    );
    const rows = stmt.all(...uniqueIds) as { data: string }[];
    return rows.map((r) => JSON.parse(r.data) as Spec);
  }

  // ── Feature operations ──────────────────────────────────

  saveFeature(feature: Feature): void {
    this.doSaveFeature(feature);
  }

  saveFeatures(features: Feature[]): void {
    this.saveFeaturesTxn(features);
  }

  getAllFeatures(): Feature[] {
    const rows = this.stmtGetAllFeatures.all() as { data: string }[];
    return rows.map((r) => JSON.parse(r.data) as Feature);
  }

  // ── Aggregate queries ───────────────────────────────────

  getCoveredFiles(): string[] {
    const rows = this.stmtGetCoveredFiles.all() as { file_path: string }[];
    return rows.map((r) => r.file_path);
  }

  getStats(): StoreStats {
    const totalSpecs = (this.stmtCountSpecs.get() as { cnt: number }).cnt;
    const totalFeatures = (this.stmtCountFeatures.get() as { cnt: number }).cnt;
    const coveredFiles = (this.stmtCountCoveredFiles.get() as { cnt: number }).cnt;

    const byType: Record<string, number> = {};
    for (const row of this.stmtCountByType.all() as { type: string; cnt: number }[]) {
      byType[row.type] = row.cnt;
    }

    const byState: Record<string, number> = {};
    for (const row of this.stmtCountByState.all() as { state: string; cnt: number }[]) {
      byState[row.state] = row.cnt;
    }

    const byFeature: Record<string, number> = {};
    for (const row of this.stmtCountByFeature.all() as { feature_name: string; cnt: number }[]) {
      byFeature[row.feature_name] = row.cnt;
    }

    return {
      total_specs: totalSpecs,
      total_features: totalFeatures,
      covered_files: coveredFiles,
      by_type: byType,
      by_state: byState,
      by_feature: byFeature,
    };
  }

  close(): void {
    this.db.close();
  }
}
