#!/usr/bin/env node
/**
 * Build the static GitHub Pages demo from committed test scenes.
 *
 * The demo is intentionally precomputed: the browser gets a real Walkcheck
 * report and a real embedded scene, but it never uploads or analyzes a file.
 * This keeps the public page static while still exposing the interactive
 * Three.js viewer, findings, X-Ray overlay and multi-agent switching.
 */
import { mkdir, mkdtemp, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (!existsSync(resolve(ROOT, 'dist', 'analysis.js'))) {
  throw new Error('Run "npm run build" before "npm run pages".');
}
const { compactAgentReport } = await import('../dist/agent-report.js');
const execFileAsync = promisify(execFile);
const DOCS = resolve(ROOT, 'docs');
const DEMO_DIR = resolve(DOCS, 'demo');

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

async function analyzeDemo(demo, tempDirectory) {
  const scenePath = resolve(ROOT, demo.scene);
  const sceneBytes = await readFile(scenePath);
  const reportPath = join(tempDirectory, `${demo.slug}.json`);
  await execFileAsync(process.execPath, [
    resolve(ROOT, 'scripts', 'analyze-page-demo.mjs'), scenePath, demo.profile, reportPath,
  ], { cwd: ROOT, windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  const report = JSON.parse(await readFile(reportPath, 'utf8'));
  const expectedHash = createHash('sha256').update(sceneBytes).digest('hex');
  if (report.sourceSha256?.toLowerCase() !== expectedHash) {
    throw new Error(`Refusing to overwrite ${demo.slug}: analysis did not verify the exact source scene.`);
  }
  return { ...demo, report, sceneBytes };
}

async function writeDemo(demo, generateReportHtml) {
  let html = await generateReportHtml(demo.report, new Uint8Array(demo.sceneBytes));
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
  console.log(`${demo.slug}: ${demo.report.verdict}, ${demo.report.findings.length} findings, ${(html.length / 1024).toFixed(0)} KiB`);
  return { ...demo, target };
}

await mkdir(DEMO_DIR, { recursive: true });
await mkdir(resolve(DOCS, 'assets'), { recursive: true });
await copyFile(resolve(ROOT, 'assets', 'walkcheck-logo.svg'), resolve(DOCS, 'assets', 'walkcheck-logo.svg'));
await copyFile(resolve(ROOT, 'assets', 'walkcheck-logo.png'), resolve(DOCS, 'assets', 'walkcheck-logo.png'));
await copyFile(resolve(ROOT, 'assets', 'demo-preview.png'), resolve(DOCS, 'assets', 'demo-preview.png'));
for (const width of [480, 720, 960, 1280]) {
  await copyFile(resolve(ROOT, 'assets', `demo-preview-${width}.webp`), resolve(DOCS, 'assets', `demo-preview-${width}.webp`));
}
await copyFile(resolve(ROOT, 'node_modules', 'three', 'LICENSE'), resolve(DOCS, 'assets', 'three.LICENSE.txt'));
await copyFile(resolve(ROOT, 'assets', 'demo-preview-960.jpg'), resolve(DOCS, 'assets', 'demo-preview-960.jpg'));
const analysisTemp = await mkdtemp(join(tmpdir(), 'walkcheck-pages-'));
try {
  const analyzed = [];
  for (const demo of demos) analyzed.push(await analyzeDemo(demo, analysisTemp));
  const { generateReportHtml } = await import('../dist/report-html.js');
  const built = [];
  for (const demo of analyzed) built.push(await writeDemo(demo, generateReportHtml));
const benchmark = JSON.parse(await readFile(resolve(ROOT, 'benchmark_results', 'benchmark_raw.json'), 'utf8'));
const benchmarkRows = benchmark.results.map((row) => {
  const group = row.group === 'Group_A' ? 'A' : row.group === 'Group_B' ? 'B' : null;
  const outcome = row.stoppedAt === 'L0' ? 'l0'
    : row.walkcheckVerdict === 'PASS' ? 'pass'
      : row.walkcheckVerdict === 'WARN' ? 'warn'
        : row.l0GlTFValidatorPassed ? 'reject' : 'invalid';
  return {
    g: group,
    f: row.fileName,
    p: row.profile,
    v: outcome,
    k: Boolean(row.l0GlTFValidatorPassed),
    t: Number.isFinite(row.triangles) ? row.triangles : null,
    m: Number.isFinite(row.estimatedVramMB) ? row.estimatedVramMB : null,
    c: Number.isFinite(row.connectedNavmeshPercent) ? row.connectedNavmeshPercent : null,
    r: String(row.topErrorRules ?? '').split(';')[0] || String(row.topWarnRules ?? '').split(';')[0] || '',
  };
}).filter((row) => row.g);
await writeFile(resolve(DOCS, 'assets', 'benchmark-data.json'), JSON.stringify(benchmarkRows));
const medianTokens = (key) => {
  const values = benchmark.results.map((row) => row[key]).filter(Number.isFinite).sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  return Math.round(values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2);
};
const streetReport = built.find((demo) => demo.slug === 'street-blocked')?.report;
if (!streetReport) throw new Error('The blocked street report was not generated.');
const compactReport = compactAgentReport(streetReport);
await writeFile(resolve(DOCS, 'assets', 'json-example.json'), JSON.stringify({
  raw: streetReport,
  compact: compactReport,
  rawMedian: medianTokens('rawReportTokensEst'),
  compactMedian: medianTokens('agentJsonTokensEst'),
}));
const { build: bundleWebApp } = await import('esbuild');
await bundleWebApp({
  entryPoints: [resolve(DOCS, 'assets', 'home.js')],
  outfile: resolve(DOCS, 'assets', 'home.bundle.js'),
  bundle: true,
  minify: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  legalComments: 'none',
});
// docs/index.html is the authored landing page source, so report generation must leave it intact.
await writeFile(resolve(DOCS, '.nojekyll'), '');
console.log('Preserved ' + resolve(DOCS, 'index.html') + ' as the landing page source.');
console.log('Wrote ' + benchmarkRows.length + ' benchmark cells and JSON contract examples.');
console.log(`Wrote ${DEMO_DIR}`);
} finally {
  await rm(analysisTemp, { recursive: true, force: true });
}
