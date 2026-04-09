/**
 * Key Spec Evaluation Script
 *
 * For each ground truth key spec:
 *   1. Search DB specs for keyword matches (HIT)
 *   2. If miss → graph search: find specs anchored to related files
 *   3. Output: HIT / NEAR-HIT / MISS with evidence
 *
 * Usage: npx tsx benchmark/eval-key-specs.ts <db-path> <ground-truth-md>
 */

import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';

// ── Parse ground truth markdown ──────────────────────────────────

interface KeySpec {
  id: string;
  title: string;
  body: string;
  keywords: string[];
}

function parseGroundTruth(mdPath: string): KeySpec[] {
  const content = readFileSync(mdPath, 'utf-8');
  const specs: KeySpec[] = [];
  const regex = /\*\*(RX-\d+):\s*(.+?)\*\*\n([\s\S]*?)(?=\n\*\*RX-|\n##|$)/g;
  let match;

  while ((match = regex.exec(content)) !== null) {
    const id = match[1];
    const title = match[2].trim();
    const body = match[3].trim();

    // Extract keywords: significant nouns/terms from title + body
    const text = `${title} ${body}`.toLowerCase();
    const keywords = extractKeywords(text);

    specs.push({ id, title, body, keywords });
  }

  return specs;
}

function extractKeywords(text: string): string[] {
  // Remove common words, keep domain terms
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'may', 'might', 'can', 'shall', 'must',
    'of', 'in', 'to', 'for', 'with', 'on', 'at', 'from', 'by',
    'as', 'into', 'through', 'during', 'before', 'after', 'above',
    'below', 'between', 'out', 'off', 'over', 'under', 'again',
    'further', 'then', 'once', 'all', 'each', 'every', 'both',
    'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor',
    'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
    'and', 'but', 'or', 'if', 'while', 'because', 'until', 'that',
    'this', 'these', 'those', 'it', 'its', 'they', 'them', 'their',
    'we', 'our', 'you', 'your', 'he', 'she', 'him', 'her', 'his',
    'what', 'which', 'who', 'whom', 'when', 'where', 'why', 'how',
    'about', 'up', 'down', 'just', 'also', 'like', 'make', 'use',
    'used', 'using', 'get', 'set', 'new', 'first', 'last', 'one',
  ]);

  const words = text
    .replace(/[^a-z0-9\-_/.]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));

  return [...new Set(words)];
}

// ── DB queries ───────────────────────────────────────────────────

interface DbSpec {
  spec_id: string;
  feature_name: string;
  type: string;
  data: string; // JSON
}

function getAllSpecs(db: Database.Database): DbSpec[] {
  return db.prepare('SELECT spec_id, feature_name, type, data FROM specs').all() as DbSpec[];
}

function getSpecsByFile(db: Database.Database, filePath: string): DbSpec[] {
  return db
    .prepare(
      `SELECT s.spec_id, s.feature_name, s.type, s.data
       FROM specs s
       JOIN spec_files sf ON s.spec_id = sf.spec_id
       WHERE sf.file_path LIKE ?`,
    )
    .all(`%${filePath}%`) as DbSpec[];
}

function getSpecFiles(db: Database.Database, specId: string): string[] {
  return (
    db
      .prepare('SELECT file_path FROM spec_files WHERE spec_id = ?')
      .all(specId) as { file_path: string }[]
  ).map((r) => r.file_path);
}

// ── Matching logic ───────────────────────────────────────────────

type Verdict = 'HIT' | 'NEAR-HIT' | 'MISS';

interface EvalResult {
  keySpec: KeySpec;
  verdict: Verdict;
  matchedSpecs: { spec_id: string; summary: string; score: number }[];
  nearbySpecs: { spec_id: string; summary: string; score: number }[];
}

function scoreSimilarity(keywords: string[], specText: string): number {
  const lower = specText.toLowerCase();
  let hits = 0;
  for (const kw of keywords) {
    if (lower.includes(kw)) hits++;
  }
  return keywords.length > 0 ? hits / keywords.length : 0;
}

function evaluate(db: Database.Database, keySpecs: KeySpec[]): EvalResult[] {
  const allSpecs = getAllSpecs(db);
  const results: EvalResult[] = [];

  for (const ks of keySpecs) {
    // Phase 1: Direct keyword match across all specs
    const matched: EvalResult['matchedSpecs'] = [];

    for (const dbSpec of allSpecs) {
      const parsed = JSON.parse(dbSpec.data);
      const specText = `${parsed.summary || ''} ${parsed.detail || ''} ${dbSpec.spec_id}`;
      const score = scoreSimilarity(ks.keywords, specText);
      if (score >= 0.3) {
        matched.push({ spec_id: dbSpec.spec_id, summary: parsed.summary || '', score });
      }
    }
    matched.sort((a, b) => b.score - a.score);

    if (matched.length > 0 && matched[0].score >= 0.4) {
      results.push({ keySpec: ks, verdict: 'HIT', matchedSpecs: matched.slice(0, 3), nearbySpecs: [] });
      continue;
    }

    // Phase 2: Graph search — find related files, get their specs
    // Extract file paths mentioned in key spec body
    const fileRefs = ks.body.match(/[\w\-/]+\.(ts|tsx|js)/g) || [];
    const nearby: EvalResult['nearbySpecs'] = [];

    for (const fileRef of fileRefs) {
      const fileSpecs = getSpecsByFile(db, fileRef);
      for (const dbSpec of fileSpecs) {
        const parsed = JSON.parse(dbSpec.data);
        const specText = `${parsed.summary || ''} ${parsed.detail || ''}`;
        const score = scoreSimilarity(ks.keywords, specText);
        if (score >= 0.15) {
          nearby.push({ spec_id: dbSpec.spec_id, summary: parsed.summary || '', score });
        }
      }
    }

    // Also check feature-level: if key spec mentions a feature area
    const featureTerms = ks.title.toLowerCase().split(/\s+/).slice(0, 3);
    for (const dbSpec of allSpecs) {
      if (featureTerms.some((t) => dbSpec.feature_name.includes(t) || dbSpec.spec_id.includes(t))) {
        const parsed = JSON.parse(dbSpec.data);
        const specText = `${parsed.summary || ''} ${parsed.detail || ''}`;
        const score = scoreSimilarity(ks.keywords, specText);
        if (score >= 0.15) {
          nearby.push({ spec_id: dbSpec.spec_id, summary: parsed.summary || '', score });
        }
      }
    }

    // Deduplicate
    const seen = new Set<string>();
    const uniqueNearby = nearby.filter((n) => {
      if (seen.has(n.spec_id)) return false;
      seen.add(n.spec_id);
      return true;
    });
    uniqueNearby.sort((a, b) => b.score - a.score);

    const verdict: Verdict =
      uniqueNearby.length > 0 && uniqueNearby[0].score >= 0.25 ? 'NEAR-HIT' : 'MISS';

    results.push({
      keySpec: ks,
      verdict,
      matchedSpecs: matched.slice(0, 3),
      nearbySpecs: uniqueNearby.slice(0, 5),
    });
  }

  return results;
}

// ── LLM-assisted semantic evaluation ─────────────────────────────

/**
 * For MISS/low-confidence matches, output a prompt block for Claude
 * to do semantic judgment. Run with: claude -p < eval-prompts.txt
 */
function generateLLMPrompts(results: EvalResult[]): string {
  const needsReview = results.filter(
    (r) => r.verdict === 'MISS' || r.verdict === 'NEAR-HIT',
  );

  if (needsReview.length === 0) return '';

  let prompt = `You are evaluating whether extracted specs semantically cover ground truth key specs.\n\n`;
  prompt += `For each key spec below, I'll show candidate specs found via graph search.\n`;
  prompt += `Judge each as: HIT (core meaning captured), NEAR-HIT (partially captured or different framing), or MISS (not captured).\n`;
  prompt += `Be generous — if the semantic meaning is there even with different wording, it's a HIT.\n\n`;

  for (const r of needsReview) {
    prompt += `---\n`;
    prompt += `KEY SPEC ${r.keySpec.id}: ${r.keySpec.title}\n`;
    prompt += `Description: ${r.keySpec.body}\n\n`;
    prompt += `CANDIDATE SPECS:\n`;

    const candidates = [...r.matchedSpecs, ...r.nearbySpecs];
    const seen = new Set<string>();
    for (const c of candidates) {
      if (seen.has(c.spec_id)) continue;
      seen.add(c.spec_id);
      prompt += `  - [${c.spec_id}] "${c.summary}" (keyword score: ${c.score.toFixed(2)})\n`;
    }

    if (candidates.length === 0) {
      prompt += `  (no candidates found)\n`;
    }

    prompt += `\nYour verdict for ${r.keySpec.id}: HIT / NEAR-HIT / MISS?\n\n`;
  }

  return prompt;
}

// ── Report ───────────────────────────────────────────────────────

function printReport(results: EvalResult[]): void {
  const hits = results.filter((r) => r.verdict === 'HIT');
  const nearHits = results.filter((r) => r.verdict === 'NEAR-HIT');
  const misses = results.filter((r) => r.verdict === 'MISS');

  console.log('# Key Spec Evaluation Report\n');
  console.log(`| Verdict | Count | % |`);
  console.log(`|---------|-------|---|`);
  console.log(`| HIT | ${hits.length} | ${Math.round((hits.length / results.length) * 100)}% |`);
  console.log(`| NEAR-HIT | ${nearHits.length} | ${Math.round((nearHits.length / results.length) * 100)}% |`);
  console.log(`| MISS | ${misses.length} | ${Math.round((misses.length / results.length) * 100)}% |`);
  console.log(`| **Total** | **${results.length}** | |`);
  console.log('');

  // Detail per spec
  for (const r of results) {
    const icon = r.verdict === 'HIT' ? '✓' : r.verdict === 'NEAR-HIT' ? '~' : '✗';
    console.log(`${icon} **${r.keySpec.id}**: ${r.keySpec.title} → **${r.verdict}**`);

    if (r.matchedSpecs.length > 0) {
      const top = r.matchedSpecs[0];
      console.log(`  Direct: [${top.score.toFixed(2)}] ${top.spec_id} — "${top.summary}"`);
    }

    if (r.verdict !== 'HIT' && r.nearbySpecs.length > 0) {
      console.log(`  Nearby specs (graph search):`);
      for (const n of r.nearbySpecs.slice(0, 3)) {
        console.log(`    [${n.score.toFixed(2)}] ${n.spec_id} — "${n.summary}"`);
      }
    }

    if (r.verdict === 'MISS') {
      console.log(`  Keywords: ${r.keySpec.keywords.slice(0, 10).join(', ')}`);
    }
  }
}

// ── Main ─────────────────────────────────────────────────────────

const [dbPath, gtPath] = process.argv.slice(2);

if (!dbPath || !gtPath) {
  console.error('Usage: npx tsx benchmark/eval-key-specs.ts <db-path> <ground-truth.md>');
  process.exit(1);
}

const db = new Database(dbPath, { readonly: true });
const keySpecs = parseGroundTruth(gtPath);

console.error(`Loaded ${keySpecs.length} key specs from ${gtPath}`);
console.error(`Database: ${dbPath}`);
console.error('');

const results = evaluate(db, keySpecs);
printReport(results);

// Generate LLM review prompts for non-HITs
const llmPrompt = generateLLMPrompts(results);
if (llmPrompt) {
  const promptPath = dbPath.replace(/\.db$/, '-llm-review.txt');
  const { writeFileSync } = await import('node:fs');
  writeFileSync(promptPath, llmPrompt);
  console.log(`\n## LLM Review`);
  console.log(`Prompt saved to: ${promptPath}`);
  console.log(`Run: claude -p < "${promptPath}" to get semantic verdicts`);
}

db.close();
