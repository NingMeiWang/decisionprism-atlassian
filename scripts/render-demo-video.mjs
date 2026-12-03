import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, 'docs', 'media', 'video_work');
const OUT_MP4 = path.join(ROOT, 'docs', 'media', 'DecisionPrism_Codegeist2026_Demo.mp4');
const FFMPEG = 'C:\\Users\\Han\\Desktop\\大模型搞钱搞比赛项目\\06_纯代码视频工坊_VideoStudio\\hyperframes-zhiprism\\bin\\ffmpeg.exe';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const studioPkg = 'C:\\Users\\Han\\Desktop\\大模型搞钱搞比赛项目\\06_纯代码视频工坊_VideoStudio\\package.json';
const require = createRequire(studioPkg);
const { chromium } = require('playwright-core');

const PORT = 5177;
const URL = `http://127.0.0.1:${PORT}/`;
const FPS = 12; // 12fps live interactive capture upsampled cleanly to 30fps H.264

function parseSrt(srtText) {
  const blocks = srtText.trim().split(/\r?\n\r?\n/);
  const toSec = (t) => {
    const [hms, ms] = t.split(',');
    const [h, m, s] = hms.split(':').map(Number);
    return h * 3600 + m * 60 + s + Number(ms) / 1000;
  };
  return blocks
    .map((b) => {
      const lines = b.split(/\r?\n/);
      if (lines.length < 3) return null;
      const [startStr, endStr] = lines[1].split(' --> ');
      return { start: toSec(startStr), end: toSec(endStr), text: lines.slice(2).join(' ') };
    })
    .filter(Boolean);
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server failed at ${url}`);
}

const INTRO_CARD_HTML = `<!doctype html>
<html>
<head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    background: #14120f; color: #f4efe4;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    display: flex; align-items: center; justify-content: center;
    background-image:
      radial-gradient(1100px 640px at 78% -10%, rgba(31,76,143,0.32), transparent 62%),
      radial-gradient(900px 580px at 10% 108%, rgba(173,58,34,0.22), transparent 60%);
  }
  .frame { width: 1520px; border: 1px solid rgba(244,239,228,0.16); border-radius: 32px; padding: 78px 90px; background: rgba(24,22,19,0.72); position: relative; overflow: hidden; }
  .bar { position: absolute; top: 0; left: 0; right: 0; height: 5px; background: linear-gradient(90deg, #1f4c8f, #2c6a49, #f0c93f, #ad3a22); }
  .kicker { font-family: Consolas, monospace; font-size: 18px; letter-spacing: 0.22em; text-transform: uppercase; color: #f0c93f; }
  h1 { margin-top: 28px; font-family: Georgia, "Times New Roman", serif; font-size: 86px; line-height: 1.08; letter-spacing: -0.02em; }
  .sub { margin-top: 26px; font-size: 30px; line-height: 1.48; color: rgba(244,239,228,0.78); max-width: 1120px; }
  .pills { margin-top: 48px; display: flex; flex-wrap: wrap; gap: 16px; }
  .pill { border: 1px solid rgba(244,239,228,0.22); border-radius: 999px; padding: 12px 24px; font-family: Consolas, monospace; font-size: 18px; color: #f4efe4; background: rgba(244,239,228,0.05); }
  .foot { margin-top: 56px; padding-top: 28px; border-top: 1px solid rgba(244,239,228,0.14); display: flex; justify-content: space-between; font-family: Consolas, monospace; font-size: 18px; color: rgba(244,239,228,0.62); }
</style></head>
<body>
  <div class="frame">
    <div class="bar"></div>
    <div class="kicker">CODEGEIST 2026 · BUILD WITH CONTEXT · SHIP WITH CONFIDENCE</div>
    <h1>DecisionPrism for Atlassian</h1>
    <p class="sub">Expose unspoken premises (A ≠ B), catch stale Confluence spec drift via Teamwork Graph, and publish role-tailored ADR verdicts—100% Runs on Atlassian.</p>
    <div class="pills">
      <span class="pill">Atlassian Forge v2.1</span>
      <span class="pill">Teamwork Graph API</span>
      <span class="pill">@DecisionPrism Rovo Agent</span>
      <span class="pill">rovo:mcp + SKILL.md</span>
      <span class="pill">@forge/llm · Zero Egress</span>
    </div>
    <div class="foot">
      <span>Jira Issue Panel · Jira Global Page · Confluence Byline</span>
      <span>Built by DecisionPrism Lab</span>
    </div>
  </div>
</body>
</html>`;

const OUTRO_CARD_HTML = `<!doctype html>
<html>
<head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    background: #0c0d10; color: #ece7dc;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    display: flex; align-items: center; justify-content: center;
    background-image:
      radial-gradient(1000px 600px at 80% 0%, rgba(70,104,200,0.22), transparent 60%),
      radial-gradient(800px 520px at 10% 100%, rgba(200,96,60,0.14), transparent 60%);
  }
  .wrap { width: 1560px; }
  .kicker { font-family: Consolas, monospace; font-size: 18px; letter-spacing: 0.2em; text-transform: uppercase; color: #e3b93f; }
  h1 { margin-top: 16px; font-family: Georgia, serif; font-size: 64px; line-height: 1.14; }
  .grid { margin-top: 44px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: #2b303a; border: 1px solid #2b303a; border-radius: 22px; overflow: hidden; }
  .cell { background: #151820; padding: 34px 36px; }
  .tag { font-family: Consolas, monospace; font-size: 14px; letter-spacing: 0.14em; text-transform: uppercase; color: #8aacf6; }
  .cell h3 { margin-top: 12px; font-family: Georgia, serif; font-size: 28px; color: #f4efe4; }
  .cell p { margin-top: 12px; font-size: 19px; line-height: 1.5; color: #b3ada0; }
  .banner { margin-top: 36px; background: #f1ebdd; color: #15140f; border-radius: 22px; padding: 32px 42px; display: flex; justify-content: space-between; align-items: center; }
  .banner h2 { font-family: Georgia, serif; font-size: 34px; }
  .banner .url { font-family: Consolas, monospace; font-size: 20px; font-weight: 700; color: #1f4c8f; margin-top: 6px; }
  .stamp { border: 2px solid #ad3a22; outline: 1px solid #ad3a22; outline-offset: 3px; border-radius: 4px; padding: 8px 18px; font-family: Consolas, monospace; font-size: 17px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #ad3a22; transform: rotate(-2.5deg); }
</style></head>
<body>
  <div class="wrap">
    <div class="kicker">ONE FORGE APP · FIVE CODEGEIST 2026 INTEGRATIONS</div>
    <h1>Zero External API Keys. Zero Data Egress.</h1>
    <div class="grid">
      <div class="cell">
        <div class="tag">01 · Custom UI</div>
        <h3>Jira &amp; Confluence</h3>
        <p>Issue Panel, Global Workbench, and Confluence Byline rendered in archival paper broadsheet typography.</p>
      </div>
      <div class="cell">
        <div class="tag">02 · Rovo Agent</div>
        <h3>@DecisionPrism</h3>
        <p>Conversational investigator wired to dissect-decision, scan-spec-drift, and publish-adr-summary.</p>
      </div>
      <div class="cell">
        <div class="tag">03 · Atlassian MCP</div>
        <h3>rovo:mcp + SKILL.md</h3>
        <p>Exposes all 3 Forge actions via MCP so IDE coding agents audit Jira/Confluence drift on demand.</p>
      </div>
      <div class="cell">
        <div class="tag">04 · Teamwork Graph</div>
        <h3>Cross-Product Drift</h3>
        <p>Granular read:graph:* scopes trace linked RFCs &amp; PRs and flag specs stale beyond 60 days.</p>
      </div>
      <div class="cell">
        <div class="tag">05 · @forge/llm</div>
        <h3>Runs on Atlassian</h3>
        <p>Native Atlassian-hosted Claude inference with strict Zod validation inside the Forge trust boundary.</p>
      </div>
      <div class="cell">
        <div class="tag">06 · Export &amp; Audit</div>
        <h3>ADR + Offline HTML</h3>
        <p>One-click ADF comment publish back to Jira plus zero-CDN standalone executive HTML briefs.</p>
      </div>
    </div>
    <div class="banner">
      <div>
        <h2>DecisionPrism for Atlassian</h2>
        <div class="url">github.com/NingMeiWang/decisionprism-atlassian</div>
      </div>
      <div class="stamp">RUNS ON ATLASSIAN · v2.1</div>
    </div>
  </div>
</body>
</html>`;

async function injectCaptionOverlay(page) {
  await page.evaluate(() => {
    if (document.getElementById('dp-caption-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'dp-caption-bar';
    Object.assign(bar.style, {
      position: 'fixed',
      left: '50%',
      bottom: '22px',
      transform: 'translateX(-50%)',
      maxWidth: '82%',
      padding: '10px 22px',
      borderRadius: '999px',
      background: 'rgba(20, 18, 15, 0.86)',
      color: '#f4efe4',
      border: '1px solid rgba(240, 201, 63, 0.35)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      fontSize: '19px',
      fontWeight: '500',
      lineHeight: '1.35',
      textAlign: 'center',
      zIndex: '999999',
      pointerEvents: 'none',
      boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
      transition: 'opacity 0.15s ease',
      opacity: '0',
    });
    document.body.appendChild(bar);
  });
}

async function setCaption(page, text) {
  await page.evaluate((t) => {
    const bar = document.getElementById('dp-caption-bar');
    if (!bar) return;
    if (!t) {
      bar.style.opacity = '0';
      return;
    }
    bar.textContent = t;
    bar.style.opacity = '1';
  }, text || '');
}

async function main() {
  const timing = JSON.parse(fs.readFileSync(path.join(WORK, 'timing.json'), 'utf8'));
  const captions = parseSrt(fs.readFileSync(path.join(WORK, 'captions.srt'), 'utf8'));
  const totalSec = timing.total_duration;
  const totalFrames = Math.ceil(totalSec * FPS);

  const sceneMap = Object.fromEntries(timing.scenes.map((s) => [s.id, s]));
  const captionAt = (t) => {
    const hit = captions.find((c) => t >= c.start - 0.05 && t <= c.end + 0.1);
    return hit ? hit.text : '';
  };

  const server = spawn(
    'cmd.exe',
    ['/c', 'npx.cmd', 'vite', 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
    { cwd: path.join(ROOT, 'static', 'prism-ui'), stdio: 'ignore' },
  );

  let browser;
  const ffmpegProc = spawn(
    FFMPEG,
    [
      '-y',
      '-v', 'warning',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-framerate', String(FPS),
      '-i', 'pipe:0',
      '-i', timing.master_audio,
      '-vf', 'scale=1920:1080:flags=lanczos,fps=30',
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '18',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'copy',
      '-movflags', '+faststart',
      '-shortest',
      OUT_MP4,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );

  const writeFrame = (buf) =>
    new Promise((resolve, reject) => {
      if (ffmpegProc.stdin.write(buf)) resolve();
      else ffmpegProc.stdin.once('drain', resolve);
      ffmpegProc.stdin.once('error', reject);
    });

  try {
    await waitForServer(URL);
    browser = await chromium.launch({
      executablePath: CHROME,
      headless: true,
      args: ['--no-sandbox', '--disable-gpu-sandbox'],
    });

    const cardPage = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await cardPage.setContent(INTRO_CARD_HTML);
    await injectCaptionOverlay(cardPage);

    const appPage = await browser.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1.333333 });
    await appPage.goto(URL, { waitUntil: 'networkidle' });
    await appPage.evaluate(() => {
      document.documentElement.classList.remove('dark');
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    await injectCaptionOverlay(appPage);

    const outroPage = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await outroPage.setContent(OUTRO_CARD_HTML);
    await injectCaptionOverlay(outroPage);

    // Pre-schedule one-shot UI choreography triggers keyed by timestamp (seconds)
    const s1 = sceneMap.scene1_hook;
    const s2 = sceneMap.scene2_roles;
    const s3 = sceneMap.scene3_premises;
    const s4 = sceneMap.scene4_verdict;
    const s5 = sceneMap.scene5_live_custom;
    const s6 = sceneMap.scene6_architecture;

    const actions = [
      // Scene 2: Role perspective clicks A -> B -> C -> A
      {
        t: s2.scene_start + 0.2,
        run: () =>
          appPage.evaluate(() => {
            const el = document.getElementById('step-1');
            if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' });
          }),
      },
      { t: s2.scene_start + 4.2, run: () => appPage.locator('button[role="radio"]').nth(1).click() },
      { t: s2.scene_start + 8.5, run: () => appPage.locator('button[role="radio"]').nth(2).click() },
      { t: s2.scene_start + 12.6, run: () => appPage.locator('button[role="radio"]').nth(0).click() },

      // Scene 3: Step 02 X-Ray Premises + Spec Drift + Evidence Drawer
      {
        t: s3.scene_start + 0.2,
        run: () =>
          appPage.evaluate(() => {
            const el = document.getElementById('step-2');
            if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 122, behavior: 'smooth' });
          }),
      },
      { t: s3.scene_start + 10.5, run: () => appPage.locator('button[role="tab"]').nth(1).click() },
      {
        t: s3.scene_start + 19.5,
        run: () => appPage.locator('button', { hasText: 'Sources (' }).first().click(),
      },
      {
        t: s3.scene_start + 23.5,
        run: () => appPage.locator('div[role="dialog"] button', { hasText: 'Confluence' }).first().click().catch(() => {}),
      },
      {
        t: s3.scene_start + 26.2,
        run: () => appPage.locator('button[aria-label="Close evidence drawer"]').click().catch(() => {}),
      },

      // Scene 4: Step 03 Optical Darkroom Final Verdict + Publish ADR + Fact Ledger
      {
        t: s4.scene_start + 0.2,
        run: () =>
          appPage.evaluate(() => {
            const el = document.getElementById('step-3');
            if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' });
          }),
      },
      {
        t: s4.scene_start + 6.5,
        run: () => appPage.locator('button[aria-label="Toggle color theme"]').click(),
      },
      {
        t: s4.scene_start + 11.2,
        run: () => appPage.locator('button', { hasText: 'Publish ADR to' }).click(),
      },
      {
        t: s4.scene_start + 15.0,
        run: () =>
          appPage.evaluate(() => {
            window.scrollBy({ top: 430, behavior: 'smooth' });
          }),
      },
      {
        t: s4.scene_start + 17.5,
        run: () => appPage.locator('summary', { hasText: 'Spec Drift Audit' }).click().catch(() => {}),
      },

      // Scene 5: Light Mode + Live Custom Context Dissection Modal
      {
        t: s5.scene_start + 0.2,
        run: async () => {
          await appPage.locator('button[aria-label="Toggle color theme"]').click();
          await appPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
          await appPage.locator('button', { hasText: 'Dissect Context' }).click();
        },
      },
      {
        t: s5.scene_start + 6.8,
        run: () => appPage.locator('button', { hasText: 'Run Premise Dissection' }).click(),
      },
      {
        t: s5.scene_start + 10.5,
        run: () =>
          appPage.evaluate(() => {
            const el = document.getElementById('step-2');
            if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 122, behavior: 'smooth' });
          }),
      },
    ];
    let nextActionIdx = 0;

    console.log(`Rendering ${totalFrames} frames (${totalSec.toFixed(1)}s @ ${FPS}fps -> 30fps 1080p)...`);
    for (let f = 0; f < totalFrames; f++) {
      const t = f / FPS;

      while (nextActionIdx < actions.length && t >= actions[nextActionIdx].t) {
        await actions[nextActionIdx].run();
        nextActionIdx++;
      }

      const cap = captionAt(t);
      let activePage;
      if (t < 4.8) {
        activePage = cardPage;
      } else if (t >= s6.scene_start) {
        activePage = outroPage;
      } else {
        activePage = appPage;
      }

      await setCaption(activePage, cap);
      const buf = await activePage.screenshot({ type: 'jpeg', quality: 92 });
      await writeFrame(buf);

      if (f % (FPS * 15) === 0) {
        console.log(`  progress: ${t.toFixed(1)}s / ${totalSec.toFixed(1)}s`);
      }
    }

    ffmpegProc.stdin.end();
    await new Promise((resolve, reject) => {
      ffmpegProc.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
    });

    const szMb = (fs.statSync(OUT_MP4).size / (1024 * 1024)).toFixed(2);
    console.log(`SUCCESS! Rendered ${OUT_MP4} (${szMb} MB)`);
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
