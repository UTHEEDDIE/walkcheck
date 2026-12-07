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
const RAW_REPORT_URL = `${REPO_URL}/blob/main/benchmark_results/benchmark_raw.json`;
const SUMMARY_URL = `${REPO_URL}/blob/main/benchmark_results/benchmark_summary.csv`;

const demos = [
  {
    slug: 'milk-truck',
    scene: 'test_models/11_cesium-milk-truck.glb',
    profile: 'game-prop',
    title: 'Cesium milk truck',
    summary: 'A ready-made Khronos sample with a PBR texture atlas. Opens in full materials so the texture is visible.',
    credit: 'Cesium · CC BY 4.0',
    creditUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMilkTruck',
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
    .demo-home { display: inline-flex; align-items: center; gap: 5px; margin: 0 0 9px; padding: 4px 9px; border: 1px solid #2d9c76; border-radius: 999px; background: #123528; color: #9cf4d0; font: 700 10px/1 "Segoe UI", Arial, sans-serif; letter-spacing: .02em; text-decoration: none; }
    .demo-home:hover { border-color: #4edca5; background: #174633; color: #dffff2; }
    .demo-credit { margin: 0 0 9px; color: #7f94a3; font: 600 10px/1.4 "Segoe UI", Arial, sans-serif; }
    .demo-credit a { color: #8fd2f0; text-decoration: none; }
    .demo-credit a:hover { text-decoration: underline; }
    a.brand { text-decoration: none; }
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
  html = html.replace('<div class="brand">', '<a class="brand" href="../index.html" title="Back to all demos">');
  html = html.replace('</span></div>\n    <div class="head-right">', '</span></a>\n    <div class="head-right">');
  html = html.replace('<div class="summary">', '<div class="summary"><a class="demo-home" href="../index.html">← All demos</a>');
  if (demo.credit) {
    const credit = `<p class="demo-credit">${escapeHtml(demo.credit)} · <a href="${escapeHtml(demo.creditUrl)}" target="_blank" rel="noreferrer">asset source</a></p>`;
    html = html.replace('<p class="signature-row">', `${credit}<p class="signature-row">`);
  }
  if (demo.defaultDetail && demo.defaultDetail !== 'geometry') {
    const optionPattern = new RegExp(`<option value="${demo.defaultDetail}"([^>]*)>`);
    html = html.replace(optionPattern, `<option value="${demo.defaultDetail}"$1 selected>`);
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
    : demo.report.assetType === 'prop' ? 'prop' : 'no agents';
  const credit = demo.credit
    ? `<span class="card-credit">${escapeHtml(demo.credit)}</span>`
    : '';
  return `<a class="card" href="demo/${escapeHtml(demo.slug)}.html">
    <span class="card-kicker">${escapeHtml(demo.report.verdict)} · ${escapeHtml(findingText)} · ${escapeHtml(agentText)}</span>
    <h3>${escapeHtml(demo.title)}</h3>
    <p>${escapeHtml(demo.summary)}</p>
    ${credit}
    <span class="card-link">Open interactive report</span>
  </a>`;
}

function landingPage(built) {
  const primary = built.find((demo) => demo.slug === 'milk-truck') ?? built[0];
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="description" content="Walkcheck is a local glTF 2.0 validator for game-ready scenes. Inspect a real precomputed report in the browser.">
  <link rel="icon" type="image/svg+xml" href="assets/walkcheck-logo.svg">
  <link rel="alternate icon" type="image/png" href="assets/walkcheck-logo.png">
  <meta property="og:image" content="https://utheeddie.github.io/walkcheck/assets/demo-preview.png">
  <title>Walkcheck - glTF scene validation you can inspect</title>
  <style>
    :root{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#0f172a;background:#f6f9fc;font-synthesis:none;--ink:#0f172a;--muted:#64748b;--line:#e2e8f0;--paper:#f6f9fc;--white:#fff;--navy:#0f3d5e;--blue:#1d6fa5;--orange:#b84e0b;--green:#12805c}
    *{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--paper);color:var(--ink);line-height:1.55}a{color:inherit}
    .container{width:min(1120px,calc(100% - 40px));margin:0 auto}
    .site-header{position:sticky;top:0;z-index:40;border-bottom:1px solid #e2e8f0cc;background:#ffffffd9;backdrop-filter:blur(14px)}
    .header-inner{height:68px;display:flex;align-items:center;justify-content:space-between;gap:24px}
    .brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:800;letter-spacing:-.02em;font-size:17px;color:var(--navy);white-space:nowrap}
    .brand-logo{width:32px;height:32px;display:block;object-fit:contain}
    .nav{display:flex;align-items:center;gap:22px;font-size:13px;font-weight:600;color:#475569}
    .nav a{text-decoration:none}.nav a:hover{color:var(--navy)}
    .header-cta{display:inline-flex;align-items:center;min-height:38px;padding:0 15px;border-radius:8px;background:var(--navy);color:#fff;text-decoration:none;font-size:12px;font-weight:700;white-space:nowrap}.header-cta:hover{background:#0b2c45}
    .mobile-menu{display:none;position:relative}
    .mobile-menu summary{display:inline-flex;align-items:center;gap:10px;min-height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;color:var(--navy);cursor:pointer;font-size:13px;font-weight:700;list-style:none}
    .mobile-menu summary::-webkit-details-marker{display:none}
    .mobile-menu summary::after{content:"";width:7px;height:7px;margin-top:-4px;border-right:1.5px solid #64748b;border-bottom:1.5px solid #64748b;transform:rotate(45deg)}
    .mobile-menu[open] summary::after{margin-top:4px;transform:rotate(225deg)}
    .mobile-menu-panel{position:absolute;top:calc(100% + 8px);right:0;z-index:2;display:grid;width:min(240px,calc(100vw - 24px));gap:4px;padding:8px;border:1px solid var(--line);border-radius:12px;background:#fff;box-shadow:0 18px 36px #0f172a1f}
    .mobile-menu-panel a{padding:10px 12px;border-radius:7px;color:#334155;text-decoration:none;font-size:14px;font-weight:600}
    .mobile-menu-panel a:hover,.mobile-menu-panel a:focus-visible{background:#f1f5f9;color:var(--navy)}
    .mobile-menu-panel .mobile-menu-cta{margin-top:4px;background:var(--navy);color:#fff}
    .mobile-menu-panel .mobile-menu-cta:hover,.mobile-menu-panel .mobile-menu-cta:focus-visible{background:#0b2c45;color:#fff}
    .hero{position:relative;overflow:hidden;border-bottom:1px solid var(--line);padding:62px 0 64px}
    .hero:before{content:"";position:absolute;inset:0;background-image:radial-gradient(#cbd5e1 1px,transparent 1px);background-size:22px 22px;opacity:.38;mask-image:linear-gradient(180deg,#000 0%,#000 45%,transparent 92%);pointer-events:none}
    .hero-grid{position:relative;display:grid;grid-template-columns:1.04fr .96fr;gap:52px;align-items:center}
    .eyebrow{margin:0 0 14px;color:var(--blue);font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
    h1{font-size:clamp(42px,5.3vw,68px);line-height:1.02;letter-spacing:-.055em;margin:0 0 20px;max-width:12ch;text-wrap:balance;color:var(--navy)}h1 span{color:var(--orange)}
    .lead{font-size:17px;line-height:1.65;color:#52627a;max-width:54ch;margin:0 0 24px}.lead strong{color:var(--ink)}
    .actions{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 20px}
    .button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 17px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;color:var(--navy);text-decoration:none;font-size:13px;font-weight:700;box-shadow:0 1px 2px #0f172a0a}.button:hover{border-color:#94a3b8;background:#fbfdff}
    .button.primary{border-color:var(--navy);background:var(--navy);color:#fff}.button.primary:hover{border-color:#0b2c45;background:#0b2c45}
    .meta{display:flex;flex-wrap:wrap;gap:8px 16px;color:#64748b;font-size:11px;font-weight:600}.meta span{display:inline-flex;align-items:center;gap:6px}.meta span:before{content:"";width:5px;height:5px;border-radius:50%;background:#15805d}
    .preview{position:relative;margin:0;border:1px solid #d6e0ea;border-radius:16px;background:#0d1217;box-shadow:0 30px 80px -34px #0f172a66,0 2px 8px #0f172a0d;overflow:hidden;transform:rotate(.35deg)}
    .preview-bar{height:34px;display:flex;align-items:center;gap:7px;padding:0 13px;background:#111a22;border-bottom:1px solid #22303b;color:#9fb0bd;font:10px/1 ui-monospace,SFMono-Regular,Consolas,monospace}.preview-bar i{width:7px;height:7px;border-radius:50%;background:#43525f}.preview-bar i:first-child{background:#ff6b6b}.preview-bar i:nth-child(2){background:#ffc14d}.preview-bar i:nth-child(3){background:#35d99c}.preview-bar span{margin-left:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .preview picture,.preview img{display:block;width:100%;height:auto}
    .preview figcaption{display:flex;justify-content:space-between;gap:12px;padding:9px 13px;border-top:1px solid #22303b;background:#111a22;color:#93a5b2;font-size:10px}.preview figcaption strong{color:#dce8ef;font-weight:600}
    .section{padding:58px 0;border-bottom:1px solid var(--line)}
    .section[id]{scroll-margin-top:76px}
    .section-white{background:#fff}
    .section-head{max-width:700px;margin:0 0 26px}.section-head h2{font-size:clamp(25px,3vw,34px);letter-spacing:-.035em;line-height:1.15;margin:0 0 8px;color:var(--navy)}.section-head p{margin:0;color:var(--muted);font-size:15px;max-width:62ch}
    .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
    .card{display:flex;flex-direction:column;min-height:214px;padding:20px;border:1px solid var(--line);border-radius:14px;background:#fff;text-decoration:none;transition:border-color .15s ease,transform .15s ease,box-shadow .15s ease}.card:hover{border-color:#b9c9d7;transform:translateY(-2px);box-shadow:0 12px 28px -20px #0f172a55}
    .card-kicker{color:var(--blue);font-size:10px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;line-height:1.4}.card h3{font-size:19px;letter-spacing:-.02em;margin:10px 0 7px;color:var(--navy)}.card p{font-size:13px;line-height:1.55;color:#64748b;margin:0 0 18px}.card-credit{display:block;margin:0 0 16px;color:#526174;font-size:10px;font-weight:600}.card-credit a{text-decoration:none}.card-credit a:hover{text-decoration:underline}.card-link{margin-top:auto;color:var(--navy);font-size:11px;font-weight:800}.card-link:after{content:" →"}
    .checks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.check{padding:20px;border:1px solid var(--line);border-radius:14px;background:#fbfdff}.check .num{display:block;color:var(--orange);font:800 11px/1 ui-monospace,SFMono-Regular,Consolas,monospace;margin-bottom:14px}.check b{display:block;color:var(--navy);font-size:15px;margin-bottom:6px}.check p{margin:0;color:#64748b;font-size:13px;line-height:1.55}
    .steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.step{padding:20px;border-top:2px solid var(--navy);background:#fff}.step .num{color:var(--blue);font:800 11px/1 ui-monospace,SFMono-Regular,Consolas,monospace}.step h3{font-size:17px;margin:12px 0 7px;color:var(--navy)}.step p{font-size:13px;color:#64748b;margin:0}
    .benchmark{display:grid;grid-template-columns:1.1fr 1fr;gap:30px;align-items:center;padding:30px;border-radius:16px;background:var(--navy);color:#eef6fb}
    .benchmark .eyebrow{color:#8fd2f0}.benchmark h2{font-size:clamp(22px,2.6vw,30px);letter-spacing:-.03em;line-height:1.15;margin:0 0 10px}.benchmark p{margin:0;color:#b9cfdd;font-size:13px;max-width:50ch}.benchmark-links{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:14px}.benchmark-links a{color:#fff;font-size:13px;font-weight:700;text-underline-offset:3px}.benchmark-links a:hover{color:#a6e2f7}
    .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.stat{padding:14px;border:1px solid #2c5772;border-radius:10px;background:#0b2e47}.stat b{display:block;font-size:26px;line-height:1;letter-spacing:-.04em;color:#fff}.stat span{display:block;margin-top:6px;color:#aec8d7;font-size:10px;line-height:1.3}
    .code-block{border:1px solid #26323c;border-radius:12px;background:#0d1217;color:#c8d6df;padding:16px;font:12px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;overflow:auto;margin-top:16px;white-space:pre-wrap}
    .note{padding:14px 16px;border:1px solid #d8e3ec;border-radius:10px;background:#fbfdff;color:#52627a;font-size:12px;line-height:1.6;margin-top:16px}.note strong{color:var(--navy)}
    .site-footer{padding:30px 0 40px;background:#fff}
    .footer-inner{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px 24px;align-items:center;color:#526174;font-size:11px}.footer-links{display:flex;flex-wrap:wrap;gap:12px 18px}.footer-links a{text-decoration:none;color:#52627a}.footer-links a:hover{color:var(--navy)}
    @media(max-width:920px){.nav,.header-cta{display:none}.mobile-menu{display:block}.hero-grid{grid-template-columns:1fr;gap:30px}.preview{max-width:620px;transform:none}.grid,.checks,.steps{grid-template-columns:1fr 1fr}.benchmark{grid-template-columns:1fr}.footer-inner{align-items:flex-start;flex-direction:column}}
    @media(max-width:620px){.container{width:calc(100% - 24px)}.hero{padding:38px 0 42px}h1{font-size:42px}.section{padding:40px 0}.grid,.checks,.steps{grid-template-columns:1fr}.header-inner{height:60px}.header-cta{display:none}.preview figcaption{display:none}.benchmark{padding:22px}.stats{grid-template-columns:1fr 1fr}.meta{font-size:10px}}
  </style>
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="./"><img class="brand-logo" src="assets/walkcheck-logo.svg" alt="" aria-hidden="true"><span>Walkcheck</span></a>
      <nav class="nav" aria-label="Primary">
        <a href="#reports">Reports</a>
        <a href="#checks">What it checks</a>
        <a href="#how">How it works</a>
        <a href="#benchmark">Benchmark</a>
      </nav>
      <a class="header-cta" href="demo/${escapeHtml(primary.slug)}.html">Open demo</a>
      <details class="mobile-menu">
        <summary>Menu</summary>
        <nav class="mobile-menu-panel" aria-label="Mobile navigation">
          <a href="#reports">Reports</a>
          <a href="#checks">What it checks</a>
          <a href="#how">How it works</a>
          <a href="#benchmark">Benchmark</a>
          <a class="mobile-menu-cta" href="demo/${escapeHtml(primary.slug)}.html">Open demo</a>
        </nav>
      </details>
    </div>
  </header>
  <main>
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">Local glTF 2.0 validation</p>
          <h1>Ship game-ready scenes. <span>Not broken exports.</span></h1>
          <p class="lead"><strong>Walkcheck</strong> catches bad scale, missing floor, broken pivots, texture budgets and unreachable zones before a scene reaches an engine or an agent. Each finding includes a message and repair hint; object targets or positions are included when available.</p>
          <div class="actions">
            <a class="button primary" href="demo/${escapeHtml(primary.slug)}.html">Open interactive demo</a>
            <a class="button" href="#benchmark">See the benchmark</a>
          </div>
          <div class="meta"><span>0 bytes uploaded</span><span>CLI + MCP</span><span>Apache-2.0</span></div>
        </div>
        <figure class="preview">
          <div class="preview-bar"><i></i><i></i><i></i><span>Walkcheck report · precomputed</span></div>
          <picture>
            <source type="image/webp" srcset="assets/demo-preview-480.webp 480w, assets/demo-preview-720.webp 720w, assets/demo-preview-960.webp 960w, assets/demo-preview-1280.webp 1280w" sizes="(max-width: 920px) calc(100vw - 40px), 640px">
            <img src="assets/demo-preview-960.jpg" width="960" height="600" alt="Walkcheck report viewer showing a textured milk truck and findings">
          </picture>
          <figcaption><span><strong>Interactive report</strong> · orbit, findings, X-Ray</span><span>0 bytes uploaded</span></figcaption>
        </figure>
      </div>
    </section>
    <section class="section" id="reports">
      <div class="container">
        <div class="section-head"><p class="eyebrow">Open a report</p><h2>Open the actual report.</h2><p>Each card opens a complete precomputed report. The first asset is a ready-made Khronos sample with its license credited.</p></div>
        <div class="grid">
          ${built.map(demoCard).join('')}
        </div>
      </div>
    </section>
    <section class="section section-white" id="checks">
      <div class="container">
        <div class="section-head"><p class="eyebrow">The checks that matter</p><h2>From file safety to walkability.</h2><p>Walkcheck runs layered checks and stops at the first unsafe layer instead of guessing from a partial file.</p></div>
        <div class="checks">
          <div class="check"><span class="num">01</span><b>Structure and budgets</b><p>glTF validity, triangles, draw calls, texture size, VRAM and scale anomalies.</p></div>
          <div class="check"><span class="num">02</span><b>Space and floors</b><p>Pivots, ground contact, bounds, floor holes, single-sided walls and detached pieces.</p></div>
          <div class="check"><span class="num">03</span><b>Walkability</b><p>Capsule-based navmesh, spawn placement, reachable zones, bottlenecks and fall traps.</p></div>
        </div>
      </div>
    </section>
    <section class="section" id="how">
      <div class="container">
        <div class="section-head"><p class="eyebrow">The loop</p><h2>Check raw or optimized.</h2><p>Optimization is optional: if a project needs smaller files or less VRAM, compress a copy with gltfpack, meshoptimizer or glTF Transform, then validate the exact shipping artifact with Walkcheck. Local shell or AI agent, no upload and no database.</p></div>
        <div class="steps">
          <div class="step"><span class="num">01</span><h3>Prepare</h3><p>Author the raw scene. If size or VRAM matters, optimize a copy and keep named nodes, materials and extras so gameplay tags survive.</p></div>
          <div class="step"><span class="num">02</span><h3>Check</h3><p>Run Walkcheck on the raw file or the optimized copy. The report names the profile and the layer that failed.</p></div>
          <div class="step"><span class="num">03</span><h3>Read guidance</h3><p>Each finding includes a message and repair hint. Use node, material or texture names, positions and remediation actions when supplied.</p></div>
          <div class="step"><span class="num">04</span><h3>Re-run</h3><p>Fix in Blender or Three.js, check again, and compare reports with <code>walkcheck diff</code>.</p></div>
        </div>
      </div>
    </section>
    <section class="section section-white" id="benchmark">
      <div class="container">
        <div class="benchmark">
          <div><p class="eyebrow">Measured, not marketed</p><h2>The gap, in percentages.</h2><p>On the final fair-class sample, 91.4% pass the Khronos validator, while 98.6% fail Walkcheck's target-class checks. 12.9% stop at L0.</p><div class="benchmark-links"><a href="${REPORT_URL}" target="_blank" rel="noopener noreferrer">Full report ↗</a><a href="${RAW_REPORT_URL}" target="_blank" rel="noopener noreferrer">Raw JSON ↗</a><a href="${SUMMARY_URL}" target="_blank" rel="noopener noreferrer">CSV summary ↗</a></div><p style="margin-top:10px;color:#8fb2c6;font-size:11px">Percentages are rounded. The sample is intentionally small, so treat them as a signal, not a universal score.</p></div>
          <div class="stats">
            <div class="stat"><b>91.4%</b><span>Khronos pass</span></div>
            <div class="stat"><b>98.6%</b><span>Walkcheck reject</span></div>
            <div class="stat"><b>12.9%</b><span>stopped at L0</span></div>
          </div>
        </div>
      </div>
    </section>
    <section class="section" id="run">
      <div class="container">
        <div class="section-head"><p class="eyebrow">Run it locally</p><h2>Check your own scene.</h2><p>The Pages demo uses saved reports and does not inspect files. To check a scene, run Walkcheck from a source checkout. Requires Node.js 22.12 or newer.</p></div>
        <div class="code-block">git clone https://github.com/UTHEEDDIE/walkcheck.git
cd walkcheck
npm install
npm run build
node dist/cli.js check ./scene.glb --profile playable-interior --out ./output</div>
        <div class="note"><strong>After the npm release:</strong> run this command after version 0.0.1 is published.</div>
        <div class="code-block">npx walkcheck@0.0.1 check ./scene.glb --profile playable-interior --out ./output</div>
        <div class="note"><strong>Static demo:</strong> this page does not upload or analyze files. The three reports above were generated locally ahead of time.</div>
      </div>
    </section>
  </main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <a class="brand" href="./"><img class="brand-logo" src="assets/walkcheck-logo.svg" alt="" aria-hidden="true"><span>Walkcheck</span></a>
      <div class="footer-links">
        <a href="${REPO_URL}#readme">README</a>
        <a href="${REPO_URL}/blob/main/GUIDE.md">Guide</a>
        <a href="${REPO_URL}/blob/main/test_models/ATTRIBUTION.md">Asset licenses</a>
        <a href="${REPO_URL}/blob/main/LICENSE">Apache-2.0</a>
      </div>
      <span>Local validation · 0 bytes uploaded</span>
    </div>
  </footer>
  <script>
    document.querySelectorAll('.mobile-menu-panel a').forEach((link) => {
      link.addEventListener('click', () => { link.closest('.mobile-menu').open = false; });
    });
  </script>
</body>
</html>`;
}

await mkdir(DEMO_DIR, { recursive: true });
await mkdir(resolve(DOCS, 'assets'), { recursive: true });
await copyFile(resolve(ROOT, 'assets', 'walkcheck-logo.svg'), resolve(DOCS, 'assets', 'walkcheck-logo.svg'));
await copyFile(resolve(ROOT, 'assets', 'walkcheck-logo.png'), resolve(DOCS, 'assets', 'walkcheck-logo.png'));
await copyFile(resolve(ROOT, 'assets', 'demo-preview.png'), resolve(DOCS, 'assets', 'demo-preview.png'));
for (const width of [480, 720, 960, 1280]) {
  await copyFile(resolve(ROOT, 'assets', `demo-preview-${width}.webp`), resolve(DOCS, 'assets', `demo-preview-${width}.webp`));
}
await copyFile(resolve(ROOT, 'assets', 'demo-preview-960.jpg'), resolve(DOCS, 'assets', 'demo-preview-960.jpg'));
const built = [];
for (const demo of demos) built.push(await buildDemo(demo));
await writeFile(resolve(DOCS, 'index.html'), landingPage(built));
await writeFile(resolve(DOCS, '.nojekyll'), '');
console.log(`Wrote ${resolve(DOCS, 'index.html')}`);
console.log(`Wrote ${DEMO_DIR}`);
