import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { SpecStore } from '../../src/store/index.js';
import { discoverFiles } from '../../src/code-intel/index.js';
import type { Spec, Feature } from '../../src/types.js';

let tmpDir: string;
let store: SpecStore;

const NOW = '2026-04-07T00:00:00Z';

// ── Sample specs ──────────────────────────────────────────────

const authContractSpec: Spec = {
  spec_id: 'auth/contract/login-flow',
  feature_name: 'auth',
  type: 'contract',
  summary: 'Login flow contract',
  detail: 'Defines the login endpoint contract',
  anchors: [
    { file: 'src/auth.ts', symbols: ['login', 'validateCredentials'] },
  ],
  relations: [],
  confidence: 0.9,
  state: 'active',
  provenance: 'test',
  created_at: NOW,
  updated_at: NOW,
};

const authDecisionSpec: Spec = {
  spec_id: 'auth/decision/jwt-tokens',
  feature_name: 'auth',
  type: 'decision',
  summary: 'Use JWT for auth tokens',
  anchors: [{ file: 'src/auth.ts' }],
  relations: [],
  confidence: 0.85,
  state: 'active',
  provenance: 'test',
  created_at: NOW,
  updated_at: NOW,
};

const dbConventionSpec: Spec = {
  spec_id: 'database/convention/connection-pool',
  feature_name: 'database',
  type: 'convention',
  summary: 'Connection pooling convention',
  anchors: [{ file: 'src/db.ts' }],
  relations: [
    {
      type: 'depends_on',
      target_spec_id: 'auth/contract/login-flow',
      description: 'DB auth requires login contract',
    },
  ],
  confidence: 0.8,
  state: 'active',
  provenance: 'test',
  created_at: NOW,
  updated_at: NOW,
};

// ── Sample features ───────────────────────────────────────────

const authFeature: Feature = {
  feature_id: 'auth',
  name: 'Authentication',
  type: 'business',
  description: 'User auth',
  key_files: ['src/auth.ts'],
  parent: undefined,
};

const dbFeature: Feature = {
  feature_id: 'database',
  name: 'Database',
  type: 'platform',
  description: 'DB access',
  key_files: ['src/db.ts'],
  parent: undefined,
};

// ── Lifecycle ─────────────────────────────────────────────────

beforeEach(() => {
  // Create temp repo with sample files
  tmpDir = mkdtempSync(join(tmpdir(), 'shadowrepo-integration-'));

  mkdirSync(join(tmpDir, 'src'), { recursive: true });
  mkdirSync(join(tmpDir, 'docs'), { recursive: true });

  writeFileSync(
    join(tmpDir, 'src', 'auth.ts'),
    'export function login() {}\nexport function validateCredentials() {}\n',
  );
  writeFileSync(
    join(tmpDir, 'src', 'db.ts'),
    'export function connect() {}\nexport function query() {}\n',
  );
  writeFileSync(
    join(tmpDir, 'src', 'utils.ts'),
    'export function formatDate() {}\n',
  );
  writeFileSync(join(tmpDir, 'README.md'), '# Test Project\n');
  writeFileSync(join(tmpDir, 'docs', 'arch.md'), '# Architecture\n');
  writeFileSync(join(tmpDir, '.gitignore'), 'node_modules\n');

  // Open an in-memory store (use :memory: for speed)
  store = new SpecStore(':memory:');
});

afterEach(() => {
  store.close();
  rmSync(tmpDir, { recursive: true, force: true });
});

// ── Tests ─────────────────────────────────────────────────────

describe('integration: store + code-intel round-trip', () => {
  test('file discovery finds source files and documents', () => {
    const result = discoverFiles(tmpDir, { skipPatterns: [] });

    const sortedSources = [...result.sourceFiles].sort();
    expect(sortedSources).toEqual([
      'src/auth.ts',
      'src/db.ts',
      'src/utils.ts',
    ]);

    const sortedDocs = [...result.documents].sort();
    expect(sortedDocs).toEqual(['README.md', 'docs/arch.md']);
  });

  test('save and retrieve features', () => {
    store.saveFeatures([authFeature, dbFeature]);

    const features = store.getAllFeatures();
    expect(features).toHaveLength(2);

    const ids = features.map((f) => f.feature_id).sort();
    expect(ids).toEqual(['auth', 'database']);
  });

  test('save specs and query by file', () => {
    store.saveSpecs([authContractSpec, authDecisionSpec, dbConventionSpec]);

    const authFileSpecs = store.getSpecsByFile('src/auth.ts');
    expect(authFileSpecs).toHaveLength(2);

    const specIds = authFileSpecs.map((s) => s.spec_id).sort();
    expect(specIds).toEqual([
      'auth/contract/login-flow',
      'auth/decision/jwt-tokens',
    ]);
  });

  test('query specs by feature', () => {
    store.saveSpecs([authContractSpec, authDecisionSpec, dbConventionSpec]);

    const authSpecs = store.getSpecsByFeature('auth');
    expect(authSpecs).toHaveLength(2);

    const specIds = authSpecs.map((s) => s.spec_id).sort();
    expect(specIds).toEqual([
      'auth/contract/login-flow',
      'auth/decision/jwt-tokens',
    ]);
  });

  test('query related specs via relations', () => {
    store.saveSpecs([authContractSpec, authDecisionSpec, dbConventionSpec]);

    // The db convention spec depends_on auth/contract/login-flow,
    // so querying related specs for the db spec should return the auth contract.
    const related = store.getRelatedSpecs('database/convention/connection-pool');
    expect(related).toHaveLength(1);
    expect(related[0].spec_id).toBe('auth/contract/login-flow');
  });

  test('covered files and coverage ratio', () => {
    store.saveSpecs([authContractSpec, authDecisionSpec, dbConventionSpec]);

    const coveredFiles = store.getCoveredFiles().sort();
    expect(coveredFiles).toEqual(['src/auth.ts', 'src/db.ts']);

    // Discover all source files to compute coverage
    const { sourceFiles } = discoverFiles(tmpDir, { skipPatterns: [] });
    const coverage = coveredFiles.length / sourceFiles.length;
    expect(coverage).toBeCloseTo(2 / 3, 2);
  });

  test('store stats reflect saved data', () => {
    store.saveFeatures([authFeature, dbFeature]);
    store.saveSpecs([authContractSpec, authDecisionSpec, dbConventionSpec]);

    const stats = store.getStats();

    expect(stats.total_specs).toBe(3);
    expect(stats.total_features).toBe(2);
    expect(stats.covered_files).toBe(2);

    expect(stats.by_type).toEqual({
      contract: 1,
      decision: 1,
      convention: 1,
    });

    expect(stats.by_state).toEqual({ active: 3 });

    expect(stats.by_feature).toEqual({
      auth: 2,
      database: 1,
    });
  });

  test('round-trip integrity: all spec fields preserved', () => {
    store.saveSpecs([authContractSpec, authDecisionSpec, dbConventionSpec]);

    // Auth contract — verify anchors with symbols
    const contract = store.getSpec('auth/contract/login-flow');
    expect(contract).not.toBeNull();
    expect(contract!.spec_id).toBe(authContractSpec.spec_id);
    expect(contract!.feature_name).toBe(authContractSpec.feature_name);
    expect(contract!.type).toBe(authContractSpec.type);
    expect(contract!.summary).toBe(authContractSpec.summary);
    expect(contract!.detail).toBe(authContractSpec.detail);
    expect(contract!.anchors).toEqual(authContractSpec.anchors);
    expect(contract!.relations).toEqual(authContractSpec.relations);
    expect(contract!.confidence).toBe(authContractSpec.confidence);
    expect(contract!.state).toBe(authContractSpec.state);
    expect(contract!.provenance).toBe(authContractSpec.provenance);
    expect(contract!.created_at).toBe(authContractSpec.created_at);
    expect(contract!.updated_at).toBe(authContractSpec.updated_at);

    // Auth decision — no symbols, no detail
    const decision = store.getSpec('auth/decision/jwt-tokens');
    expect(decision).not.toBeNull();
    expect(decision!.anchors).toEqual(authDecisionSpec.anchors);
    expect(decision!.detail).toBeUndefined();

    // DB convention — verify relation preserved
    const convention = store.getSpec('database/convention/connection-pool');
    expect(convention).not.toBeNull();
    expect(convention!.relations).toHaveLength(1);
    expect(convention!.relations[0]).toEqual({
      type: 'depends_on',
      target_spec_id: 'auth/contract/login-flow',
      description: 'DB auth requires login contract',
    });
  });

  test('getSpec returns null for non-existent spec', () => {
    expect(store.getSpec('nonexistent/spec/id')).toBeNull();
  });

  test('related specs query is bidirectional', () => {
    store.saveSpecs([authContractSpec, authDecisionSpec, dbConventionSpec]);

    // Query from the target side — auth contract should show db convention as related
    const related = store.getRelatedSpecs('auth/contract/login-flow');
    expect(related).toHaveLength(1);
    expect(related[0].spec_id).toBe('database/convention/connection-pool');
  });
});
