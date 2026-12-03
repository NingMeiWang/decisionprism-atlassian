import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'docs', 'media');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Reuse playwright-core already installed in local VideoStudio
const studioPkg = 'C:\\Users\\Han\\Desktop\\大模型搞钱搞比赛项目\\06_纯代码视频工坊_VideoStudio\\package.json';
const require = createRequire(studioPkg);
const { chromium } = require('playwright-core');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 5176;
const URL = `http://127.0.0.1:${PORT}/`;

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server did not start at ${url}`);
}

async function main() {
  const server = spawn(
    'cmd.exe',
    ['/c', 'npx.cmd', 'vite', 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
    { cwd: path.join(ROOT, 'static', 'prism-ui'), stdio: 'ignore' },
  );

  let browser;
  try {
    await waitForServer(URL);
    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--no-sandbox', '--disable-gpu-sandbox'],
    });

    // 1. Render crisp 512x512 PNG App Icon from SVG
    const iconSvg = fs.readFileSync(path.join(ROOT, 'docs', 'decisionprism-icon.svg'), 'utf8');
    const iconPage = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
    await iconPage.setContent(
      `<!doctype html><html><body style="margin:0;padding:0;background:transparent;overflow:hidden">${iconSvg}</body></html>`,
    );
    await iconPage.screenshot({ path: path.join(OUT_DIR, 'decisionprism-icon-512.png'), omitBackground: true });
    await iconPage.close();

    // 2. Capture 4 official 1440x900 Marketplace & Devpost showcase plates
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      document.documentElement.classList.remove('dark');
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(450);

    // Shot 1: Light Mode Hero + Step 01 Role Context
    await page.screenshot({ path: path.join(OUT_DIR, '01-light-cover-and-roles.png') });

    // Shot 2: Step 02 X-Ray Premise Clash + Stale Spec Drift (114d)
    await page.locator('button[role="tab"]').nth(1).click();
    await page.evaluate(() => {
      const el = document.getElementById('step-2');
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 124);
    });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT_DIR, '02-xray-premise-and-spec-drift.png') });

    // Shot 3: Optical Darkroom Mode — Step 03 Final Verdict Climax Card + Split Fact Ledger
    await page.locator('button[aria-label="Toggle color theme"]').click();
    await page.locator('button[role="radio"]').nth(1).click();
    await page.evaluate(() => {
      const el = document.getElementById('step-3');
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 124);
    });
    await page.waitForTimeout(550);
    await page.screenshot({ path: path.join(OUT_DIR, '03-darkroom-final-verdict-ledger.png') });

    // Shot 4: Light Mode + Teamwork Graph Evidence Drawer open
    await page.locator('button[aria-label="Toggle color theme"]').click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(350);
    await page.locator('button', { hasText: 'Graph (' }).first().click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT_DIR, '04-teamwork-graph-evidence-drawer.png') });

    await page.close();
    console.log('Marketplace media kit generated in:', OUT_DIR);
    for (const f of fs.readdirSync(OUT_DIR).sort()) {
      const sz = (fs.statSync(path.join(OUT_DIR, f)).size / 1024).toFixed(1);
      console.log(`  - ${f} (${sz} KB)`);
    }
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
    try {
      spawn('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
