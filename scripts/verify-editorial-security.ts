import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors: string[] = [];

function walk(dir: string, exts: string[]): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

// 1. Editorial & Security audit on UI files
const uiFiles = walk(path.join(ROOT, 'static', 'prism-ui'), ['.ts', '.tsx', '.css', '.html']);
for (const file of uiFiles) {
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.tsx') && /\bdark:[a-zA-Z0-9_-]+/.test(content)) {
    errors.push(`[Editorial Violation] Found hardcoded dark:* Tailwind class in ${rel}`);
  }
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com/.test(content)) {
    errors.push(`[Zero-CDN Violation] Found external CDN link in ${rel}`);
  }
  if (/dangerouslySetInnerHTML/.test(content)) {
    errors.push(`[Security Violation] Found dangerouslySetInnerHTML in ${rel}`);
  }
}

// 2. Secret leak audit across src & static
const allCode = walk(ROOT, ['.ts', '.tsx', '.yml', '.yaml', '.json']);
for (const file of allCode) {
  if (file.includes('verify-editorial-security.ts')) continue;
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  if (/KGAT_[a-zA-Z0-9]{16,}|AIzaSy[a-zA-Z0-9_-]{20,}|sk-[a-zA-Z0-9]{24,}|ATATT3x[a-zA-Z0-9_-]{20,}/.test(content)) {
    errors.push(`[Secret Leak] Potential API token detected in ${rel}`);
  }
}

// 3. Manifest compliance check for all 5 Codegeist 2026 prize targets
const manifest = fs.readFileSync(path.join(ROOT, 'manifest.yml'), 'utf8');
const requiredManifestMarkers = [
  'rovo:',
  'jira:issuePanel:',
  'confluence:contentBylineItem:',
  'rovo:agent:',
  'rovo:mcp:',
  'llm:',
  'read:graph:issue:jira',
  'read:graph:page:confluence',
];
for (const marker of requiredManifestMarkers) {
  if (!manifest.includes(marker)) {
    errors.push(`[Manifest Missing] Required Codegeist module/scope not found: ${marker}`);
  }
}

if (errors.length > 0) {
  console.error('Editorial & Security Audit FAILED:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `Editorial & Security Audit PASSED (${uiFiles.length} UI files checked, 0 dark:* leaks, 0 external CDNs, 0 secrets, all 5 Codegeist prize modules verified).`,
);
