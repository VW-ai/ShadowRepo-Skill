/**
 * shadowrepo init — set up Shadow Repo in a target repository.
 *
 * 1. Creates .shadowrepo/ directory
 * 2. Copies methodology.md template
 * 3. Appends Shadow Repo section to CLAUDE.md (or creates it)
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Resolve path to a bundled template file. */
function templatePath(name: string): string {
  // In dist/setup/init.js → templates are at ../../templates/
  return join(__dirname, '..', '..', 'templates', name);
}

export function initShadowRepo(targetRepoPath: string): void {
  const shadowDir = join(targetRepoPath, '.shadowrepo');
  mkdirSync(shadowDir, { recursive: true });

  // ── Copy methodology.md ──────────────────────────────
  const methodologySrc = templatePath('methodology.md.template');
  const methodologyDest = join(shadowDir, 'methodology.md');

  if (!existsSync(methodologyDest)) {
    const content = readFileSync(methodologySrc, 'utf-8');
    writeFileSync(methodologyDest, content, 'utf-8');
    console.error(`[shadowrepo] Created ${methodologyDest}`);
  } else {
    console.error(`[shadowrepo] ${methodologyDest} already exists, skipping`);
  }

  // ── Append to CLAUDE.md ──────────────────────────────
  const claudeMdPath = join(targetRepoPath, 'CLAUDE.md');
  const templateContent = readFileSync(templatePath('CLAUDE.md.template'), 'utf-8');

  const MARKER = '<!-- shadowrepo:start -->';
  const MARKER_END = '<!-- shadowrepo:end -->';
  const wrappedContent = `${MARKER}\n${templateContent}\n${MARKER_END}`;

  if (existsSync(claudeMdPath)) {
    const existing = readFileSync(claudeMdPath, 'utf-8');

    if (existing.includes(MARKER)) {
      // Replace existing Shadow Repo section
      const re = new RegExp(
        `${escapeRegex(MARKER)}[\\s\\S]*?${escapeRegex(MARKER_END)}`,
      );
      const updated = existing.replace(re, wrappedContent);
      writeFileSync(claudeMdPath, updated, 'utf-8');
      console.error(`[shadowrepo] Updated Shadow Repo section in ${claudeMdPath}`);
    } else {
      // Append
      writeFileSync(claudeMdPath, existing + '\n\n' + wrappedContent + '\n', 'utf-8');
      console.error(`[shadowrepo] Appended Shadow Repo section to ${claudeMdPath}`);
    }
  } else {
    writeFileSync(claudeMdPath, wrappedContent + '\n', 'utf-8');
    console.error(`[shadowrepo] Created ${claudeMdPath}`);
  }

  console.error('[shadowrepo] Init complete. MCP server is ready to use.');
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ── CLI entry point ───────────────────────────────────────
if (process.argv[1] && process.argv[1].includes('init')) {
  const target = process.argv[2] || '.';
  initShadowRepo(target);
}
