#!/usr/bin/env node
/**
 * Build the static GitHub Pages demo from committed test scenes.
 *
 * The demo is intentionally precomputed: the browser gets a real Walkcheck
 * report and a real embedded scene, but it never uploads or analyzes a file.
 * This keeps the public page static while still exposing the interactive
 * Three.js viewer, findings, X-Ray overlay and multi-agent switching.
 */
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (!existsSync(resolve(ROOT, 'dist', 'analysis.js'))) {
  throw new Error('Run "npm run build" before "npm run pages".');
}
const { analyzeSceneFile } = await import('../dist/analysis.js');
const { generateReportHtml } = await import('../dist/report-html.js');
const DOCS = resolve(ROOT, 'docs');
const DEMO_DIR = resolve(DOCS, 'demo');
const REPO_URL = 'https://github.com/UTHEEDDIE/walkcheck';
const REPORT_URL = `${REPO_URL}/blob/main/benchmark_results/BENCHMARK_REPORT.md`;

const demos = [
  {
    slug: 'textured-room',
    scene: 'test_models/10_textured-room.glb',
    profile: 'playable-interior',
    title: 'Textured PBR room',
    summary: 'A synthetic 1024 px PBR room. Opens with full materials so base-color and metallic-roughness textures are visible.',
    defaultDetail: 'full',
  },
  {
    slug: 'street-blocked',
    scene: 'test_models/05_street-blocked.glb',
    profile: 'smogport-street-slot-50x50',
    title: 'Blocked street slot',
    summary: 'A 50 x 50 m street slot with pedestrian and vehicle agents. The cross-wall blocks connector routes.',
  },
  {
    slug: 'room-tight-door',
    scene: 'test_models/03_room-tight-door.glb',
    profile: 'playable-interior',
    title: 'Tight doorway',
    summary: 'A compact interior where the doorway is too narrow and one zone cannot be reached.',
  },
];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

function demoStyles() {
  return `<style id="walkcheck-demo-mode">
    #download-report, label.file-button[for="scene-files"], #scene-files, .source-note { display: none !important; }
    .agent-select-label { display: flex; align-items: center; gap: 6px; font-size: 11px; color: #c2d0d9; white-space: nowrap; }
    .agent-select-label select { height: 30px; padding: 0 8px; border: 1px solid #344653; border-radius: 8px; background: #1b2731; color: #edf4f8; font: inherit; font-size: 11px; }
    @media (max-width: 1500px) {
      .toolbar { flex-wrap: wrap; overflow: visible; max-height: none; }
      .source-note { display: none; }
    }
  </style>`;
}

async function buildDemo(demo) {
  const scenePath = resolve(ROOT, demo.scene);
  const sceneBytes = await readFile(scenePath);
  const report = await analyzeSceneFile(scenePath, demo.profile, { maxInputMiB: 256 });
  let html = await generateReportHtml(report, new Uint8Array(sceneBytes));
  html = html.replace('</head>', `${demoStyles()}</head>`);
  html = html.replace('<span>3D Game-Ready Walkcheck</span>', '<span>3D Game-Ready Walkcheck · demo</span>');
  if (demo.defaultDetail && demo.defaultDetail !== 'geometry') {
    html = html.replace('</body>', `<script>const detailSelect = document.getElementById('scene-detail'); if (detailSelect) { detailSelect.value = ${JSON.stringify(demo.defaultDetail)}; detailSelect.dispatchEvent(new Event('change')); }</script></body>`);
  }
  const target = resolve(DEMO_DIR, `${demo.slug}.html`);
  await writeFile(target, html);
  console.log(`${demo.slug}: ${report.verdict}, ${report.findings.length} findings, ${(html.length / 1024).toFixed(0)} KiB`);
  return { ...demo, report, target };
}

function demoCard(demo) {
  const agents = demo.report.agentResults ?? [];
  const findingCount = demo.report.findings.length;
  const findingText = findingCount > 0
    ? `${findingCount} finding${findingCount === 1 ? '' : 's'}`
    : 'no findings';
  const agentText = agents.length > 0
    ? `${agents.length} agent${agents.length === 1 ? '' : 's'}`
    : 'single agent';
  return `<a class="card" href="demo/${escapeHtml(demo.slug)}.html">
    <span class="card-kicker">${escapeHtml(demo.report.verdict)} · ${escapeHtml(findingText)} · ${escapeHtml(agentText)}</span>
    <h2>${escapeHtml(demo.title)}</h2>
    <p>${escapeHtml(demo.summary)}</p>
    <span class="card-link">Open interactive report</span>
  </a>`;
}

function landingPage(built) {
  const textured = built.find((demo) => demo.slug === 'textured-room') ?? built[0];
  const findings = built.find((demo) => demo.slug === 'street-blocked') ?? built[1];
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="description" content="Walkcheck is a local glTF 2.0 validator for game-ready scenes. Try a precomputed interactive report in the browser.">
  <link rel="icon" type="image/svg+xml" href="assets/walkcheck-logo.svg">
  <link rel="alternate icon" type="image/png" href="assets/walkcheck-logo.png">
  <meta property="og:image" content="https://utheeddie.github.io/walkcheck/assets/walkcheck-logo.png">
  <title>Walkcheck · glTF scene validation you can inspect</title>
  <style>
    :root{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#edf3f8;background:#0d1217;font-synthesis:none;--muted:#9aa8b5;--line:#27313b;--panel:#141b22;--green:#35d99c;--red:#ff566b;--yellow:#ffc14d}
    *{box-sizing:border-box}html,body{margin:0;min-height:100%;background:radial-gradient(1000px 550px at 22% -10%,#21303a 0%,#0d1217 62%)}body{line-height:1.5}a{color:inherit}
    .wrap{width:min(1080px,calc(100% - 40px));margin:0 auto;padding:42px 0 30px}
    .brand{display:flex;align-items:center;gap:12px;font-size:13px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#dfe9f0}.brand-logo{width:34px;height:34px;display:block;flex:0 0 auto;object-fit:contain}.hero-logo{width:112px;height:112px;display:block;margin:30px 0 0;filter:drop-shadow(0 14px 34px #0008)}
    h1{font-size:clamp(38px,7vw,76px);line-height:.95;letter-spacing:-.055em;margin:34px 0 18px;max-width:900px}h1 span{color:var(--green)}
    .lead{font-size:clamp(16px,2.2vw,21px);color:#c4d0d9;max-width:760px;margin:0 0 24px}.lead strong{color:#fff}
    .actions{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 38px}.button{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 18px;border:1px solid #344653;border-radius:10px;background:#182129;color:#edf4f8;text-decoration:none;font-size:13px;font-weight:700}.button.primary{border-color:#2d9c76;background:#123528;color:#dffff2}.button:hover{border-color:#557181;background:#202d37}.button.primary:hover{border-color:#4edca5;background:#174633}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}.card{display:flex;flex-direction:column;min-height:190px;padding:20px;border:1px solid var(--line);border-radius:14px;background:linear-gradient(180deg,#161e26,#121920);text-decoration:none;transition:border-color .15s ease,transform .15s ease}.card:hover{border-color:#3d8f73;transform:translateY(-2px)}.card-kicker{font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#81ecc0}.card h2{font-size:20px;margin:10px 0 7px}.card p{font-size:13px;color:#9fb0bd;margin:0 0 18px}.card-link{margin-top:auto;color:#8fe9c4;font-size:12px;font-weight:700}
    .section{margin-top:36px;padding-top:24px;border-top:1px solid var(--line)}.section h2{font-size:14px;letter-spacing:.12em;text-transform:uppercase;color:#8fa0ae;margin:0 0 12px}.section p{color:#a9b8c3;font-size:14px;max-width:800px}
    .checks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:16px 0 0}.check{padding:12px 14px;border:1px solid #293641;border-radius:10px;background:#10171d;color:#bdc9d2;font-size:12px}.check b{display:block;color:#edf3f8;font-size:13px;margin-bottom:3px}
    pre{margin:14px 0 0;padding:16px;border:1px solid #293641;border-radius:10px;background:#10171d;color:#c8d6df;font:12px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace;overflow:auto}
    footer{display:flex;flex-wrap:wrap;gap:10px 20px;justify-content:space-between;margin-top:34px;padding-top:18px;border-top:1px solid var(--line);color:#7f909c;font-size:12px}footer a{color:#a9c4d2;text-decoration:none}footer a:hover{color:#fff}
    @media(max-width:760px){.wrap{width:min(100% - 24px,1080px);padding-top:26px}.grid,.checks{grid-template-columns:1fr}.lead{font-size:16px}}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="brand"><img class="brand-logo" src="assets/walkcheck-logo.svg" alt="" aria-hidden="true"><span>Walkcheck</span></div>
    <img class="hero-logo" src="assets/walkcheck-logo.svg" alt="Walkcheck logo" width="112" height="112">
    <h1>Scene validation you can <span>inspect</span>, not just read.</h1>
    <p class="lead"><strong>Walkcheck</strong> is a local glTF 2.0 validator for game-ready scenes. The demo below is a real precomputed report: orbit the scene, click findings, switch agents and inspect the X-Ray navmesh.</p>
    <div class="actions">
      <a class="button primary" href="demo/${escapeHtml(textured.slug)}.html">Open textured demo</a>
      <a class="button" href="demo/${escapeHtml(findings.slug)}.html">Open findings demo</a>
      <a class="button" href="${REPORT_URL}">Benchmark report</a>
      <a class="button" href="${REPO_URL}">GitHub</a>
    </div>
    <div class="grid">
      ${built.map(demoCard).join('')}
    </div>
    <div class="section">
      <h2>What to try</h2>
      <div class="checks">
        <div class="check"><b>Orbit the scene</b>Drag to rotate, wheel to zoom.</div>
        <div class="check"><b>Inspect findings</b>Click a finding to focus its position.</div>
        <div class="check"><b>Switch agents</b>Use the agent selector to compare navmesh coverage.</div>
        <div class="check"><b>Toggle X-Ray</b>Show or hide the walkable navmesh overlay.</div>
        <div class="check"><b>Fit scene / slot</b>Compare the asset with its profile bounds.</div>
        <div class="check"><b>Change detail</b>Geometry, base color or full materials. The textured room starts at full materials.</div>
      </div>
    </div>
    <div class="section">
      <h2>What this page is not</h2>
      <p>This is a static, precomputed demo. It does not upload or analyze your files, and the browser preview is not the validator. To check your own scene, install Walkcheck and run it locally:</p>
      <pre>npm install
npm run build
node dist/cli.js check ./scene.glb --profile playable-interior --out ./output</pre>
    </div>
    <footer>
      <span>Walkcheck v0.1 · local validation · 0 bytes uploaded</span>
      <span><a href="${REPO_URL}#readme">README</a> · <a href="${REPO_URL}/blob/main/GUIDE.md">Guide</a> · <a href="${REPO_URL}/blob/main/LICENSE">License</a></span>
    </footer>
  </div>
</body>
</html>`;
}

await mkdir(DEMO_DIR, { recursive: true });
await mkdir(resolve(DOCS, 'assets'), { recursive: true });
await copyFile(resolve(ROOT, 'assets', 'walkcheck-logo.svg'), resolve(DOCS, 'assets', 'walkcheck-logo.svg'));
await copyFile(resolve(ROOT, 'assets', 'walkcheck-logo.png'), resolve(DOCS, 'assets', 'walkcheck-logo.png'));
const built = [];
for (const demo of demos) built.push(await buildDemo(demo));
await writeFile(resolve(DOCS, 'index.html'), landingPage(built));
await writeFile(resolve(DOCS, '.nojekyll'), '');
console.log(`Wrote ${resolve(DOCS, 'index.html')}`);
console.log(`Wrote ${DEMO_DIR}`);
