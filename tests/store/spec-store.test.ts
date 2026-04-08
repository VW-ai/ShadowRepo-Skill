import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { SpecStore } from '../../src/store/index.js';
import type { Spec, Feature } from '../../src/types.js';

function makeSpec(overrides?: Partial<Spec>): Spec {
  return {
    spec_id: 'auth/contract/jwt-validation',
    feature_name: 'auth',
    type: 'contract',
    summary: 'JWT tokens are validated on every request',
    detail: undefined,
    anchors: [{ file: 'src/auth/jwt.ts', symbols: ['verifyToken'] }],
    relations: [],
    confidence: 0.9,
    state: 'active',
    provenance: 'code_scan',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

function makeFeature(overrides?: Partial<Feature>): Feature {
  return {
    feature_id: 'auth',
    name: 'Authentication',
    type: 'business',
    description: 'User authentication and authorization',
    key_files: ['src/auth/jwt.ts', 'src/auth/session.ts'],
    ...overrides,
  };
}

describe('SpecStore', () => {
  let store: SpecStore;
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'spec-store-test-'));
    store = new SpecStore(join(tempDir, 'test.db'));
  });

  afterEach(() => {
    store.close();
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('saveSpec + getSpec round-trip preserves all fields', () => {
    const spec = makeSpec();
    store.saveSpec(spec);

    const retrieved = store.getSpec(spec.spec_id);
    expect(retrieved).not.toBeNull();
    expect(retrieved).toEqual(spec);
  });

  it('saveSpecs batch saves multiple specs that are all retrievable', () => {
    const specs = [
      makeSpec({ spec_id: 'spec-1', summary: 'First' }),
      makeSpec({ spec_id: 'spec-2', summary: 'Second' }),
      makeSpec({ spec_id: 'spec-3', summary: 'Third' }),
    ];

    store.saveSpecs(specs);

    for (const spec of specs) {
      const retrieved = store.getSpec(spec.spec_id);
      expect(retrieved).toEqual(spec);
    }
  });

  it('getSpecsByFile returns specs anchored to the queried file path', () => {
    const spec = makeSpec({
      anchors: [
        { file: 'src/a.ts', symbols: ['foo'] },
        { file: 'src/b.ts', symbols: ['bar'] },
      ],
    });
    store.saveSpec(spec);

    expect(store.getSpecsByFile('src/a.ts')).toEqual([spec]);
    expect(store.getSpecsByFile('src/b.ts')).toEqual([spec]);
    expect(store.getSpecsByFile('src/c.ts')).toEqual([]);
  });

  it('getSpecsByFeature returns only specs matching the feature name', () => {
    const specAuth = makeSpec({ spec_id: 'auth-spec', feature_name: 'auth' });
    const specPayments = makeSpec({ spec_id: 'pay-spec', feature_name: 'payments' });
    store.saveSpecs([specAuth, specPayments]);

    const authSpecs = store.getSpecsByFeature('auth');
    expect(authSpecs).toHaveLength(1);
    expect(authSpecs[0]!.spec_id).toBe('auth-spec');

    const paySpecs = store.getSpecsByFeature('payments');
    expect(paySpecs).toHaveLength(1);
    expect(paySpecs[0]!.spec_id).toBe('pay-spec');

    expect(store.getSpecsByFeature('nonexistent')).toEqual([]);
  });

  it('getSpecsByType filters specs by their type', () => {
    const contractSpec = makeSpec({ spec_id: 'c1', type: 'contract' });
    const intentSpec = makeSpec({ spec_id: 'i1', type: 'intent' });
    const decisionSpec = makeSpec({ spec_id: 'd1', type: 'decision' });
    store.saveSpecs([contractSpec, intentSpec, decisionSpec]);

    const contracts = store.getSpecsByType('contract');
    expect(contracts).toHaveLength(1);
    expect(contracts[0]!.spec_id).toBe('c1');

    const intents = store.getSpecsByType('intent');
    expect(intents).toHaveLength(1);
    expect(intents[0]!.spec_id).toBe('i1');

    expect(store.getSpecsByType('convention')).toEqual([]);
  });

  it('getRelatedSpecs returns bidirectional relations', () => {
    const specA = makeSpec({
      spec_id: 'spec-a',
      relations: [
        { type: 'depends_on', target_spec_id: 'spec-b', description: 'A depends on B' },
      ],
    });
    const specB = makeSpec({
      spec_id: 'spec-b',
      relations: [],
    });
    store.saveSpecs([specA, specB]);

    // A's related specs should include B
    const relatedToA = store.getRelatedSpecs('spec-a');
    expect(relatedToA).toHaveLength(1);
    expect(relatedToA[0]!.spec_id).toBe('spec-b');

    // B's related specs should include A (bidirectional)
    const relatedToB = store.getRelatedSpecs('spec-b');
    expect(relatedToB).toHaveLength(1);
    expect(relatedToB[0]!.spec_id).toBe('spec-a');
  });

  it('getCoveredFiles deduplicates files across anchors', () => {
    const spec = makeSpec({
      anchors: [
        { file: 'src/a.ts', symbols: ['foo'] },
        { file: 'src/a.ts', symbols: ['bar'] },
        { file: 'src/b.ts' },
      ],
    });
    store.saveSpec(spec);

    const files = store.getCoveredFiles();
    expect(files).toHaveLength(2);
    expect(files.sort()).toEqual(['src/a.ts', 'src/b.ts']);
  });

  it('getStats returns correct aggregate counts', () => {
    const specs = [
      makeSpec({ spec_id: 's1', feature_name: 'auth', type: 'contract', state: 'active' }),
      makeSpec({ spec_id: 's2', feature_name: 'auth', type: 'intent', state: 'active' }),
      makeSpec({ spec_id: 's3', feature_name: 'payments', type: 'contract', state: 'draft' }),
    ];
    store.saveSpecs(specs);

    const feat1 = makeFeature({ feature_id: 'auth', name: 'Auth' });
    const feat2 = makeFeature({ feature_id: 'payments', name: 'Payments' });
    store.saveFeature(feat1);
    store.saveFeature(feat2);

    const stats = store.getStats();

    expect(stats.total_specs).toBe(3);
    expect(stats.total_features).toBe(2);
    // All three specs share the same default anchor file
    expect(stats.covered_files).toBe(1);

    expect(stats.by_type).toEqual({ contract: 2, intent: 1 });
    expect(stats.by_state).toEqual({ active: 2, draft: 1 });
    expect(stats.by_feature).toEqual({ auth: 2, payments: 1 });
  });

  it('upsert updates summary and updated_at on second save', async () => {
    const now = new Date().toISOString();
    const spec = makeSpec({ created_at: now, updated_at: now });
    store.saveSpec(spec);

    // Small delay to ensure updated_at differs
    await new Promise((resolve) => setTimeout(resolve, 50));

    const laterTime = new Date().toISOString();
    const updatedSpec = makeSpec({
      summary: 'Updated summary',
      created_at: now,
      updated_at: laterTime,
    });
    store.saveSpec(updatedSpec);

    const retrieved = store.getSpec(spec.spec_id);
    expect(retrieved).not.toBeNull();
    // created_at stays the same (caller passes original value)
    expect(retrieved!.created_at).toBe(now);
    // updated_at should reflect the later save
    expect(retrieved!.updated_at).toBe(laterTime);
    // summary should be updated
    expect(retrieved!.summary).toBe('Updated summary');
  });

  it('saveFeature + getAllFeatures returns all saved features', () => {
    const feat1 = makeFeature({ feature_id: 'auth', name: 'Authentication' });
    const feat2 = makeFeature({
      feature_id: 'billing',
      name: 'Billing',
      type: 'platform',
      description: 'Billing and invoicing',
      key_files: ['src/billing/index.ts'],
    });

    store.saveFeature(feat1);
    store.saveFeature(feat2);

    const all = store.getAllFeatures();
    expect(all).toHaveLength(2);

    const ids = all.map((f) => f.feature_id).sort();
    expect(ids).toEqual(['auth', 'billing']);

    const authFeature = all.find((f) => f.feature_id === 'auth');
    expect(authFeature).toEqual(feat1);

    const billingFeature = all.find((f) => f.feature_id === 'billing');
    expect(billingFeature).toEqual(feat2);
  });
});
