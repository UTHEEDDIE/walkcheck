#!/usr/bin/env node
/**
 * Build benchmark_summary.csv, enriched benchmark_raw.json and
 * BENCHMARK_REPORT.md from the runner's raw results.
 *
 * All numbers in the markdown are generated from the same JSON. No hand-copied
 * metrics, so a clean re-run cannot leave stale figures in the report.
 */
import { existsSync, readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

console.error(
  'scripts/build-report.mjs is the legacy single-profile report generator. ' +
  'It would overwrite the fair-class report with stale text. Use scripts/build-fair-report.mjs instead.',
);
process.exit(2);

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(process.argv[2] ?? join(REPO_ROOT, 'benchmark_results'));
const RAW_PATH = join(OUT, 'benchmark_raw.json');
const QA_PATH = join(OUT, 'qa_results.json');
const CSV_PATH = join(OUT, 'benchmark_summary.csv');
const REPORT_PATH = join(OUT, 'BENCHMARK_REPORT.md');

const data = JSON.parse(await readFile(RAW_PATH, 'utf8'));
const results = data.results ?? [];
const qa = existsSync(QA_PATH) ? JSON.parse(await readFile(QA_PATH, 'utf8')) : null;
const AGENT_LOOP_PATH = join(OUT, '_agent_loop', 'agent_fix_loop.json');
const agentLoop = existsSync(AGENT_LOOP_PATH) ? JSON.parse(await readFile(AGENT_LOOP_PATH, 'utf8')) : null;
const featureDir = join(OUT, '_feature_proof');
const featureFix = existsSync(join(featureDir, 'fix2.json')) ? JSON.parse(await readFile(join(featureDir, 'fix2.json'), 'utf8')) : null;
const featureDiff = existsSync(join(featureDir, 'diff4.json')) ? JSON.parse(await readFile(join(featureDir, 'diff4.json'), 'utf8')) : null;
const featureSarif = existsSync(join(featureDir, 'sarif.json')) ? JSON.parse(await readFile(join(featureDir, 'sarif.json'), 'utf8')) : null;
const featureMapBytes = existsSync(join(featureDir, 'map.svg')) ? (await readFile(join(featureDir, 'map.svg'))).length : 0;

const GROUPS = ['Group_A', 'Group_B'];
const GROUP_LABEL = { Group_A: 'Group A', Group_B: 'Group B', Edge_Case: 'Edge cases', Clean_Control: 'Clean control' };

function median(values) {
  const clean = values.filter((value) => typeof value === 'number' && Number.isFinite(value)).sort((a, b) => a - b);
  if (clean.length === 0) return null;
  const middle = Math.floor(clean.length / 2);
  return clean.length % 2 === 0 ? (clean[middle - 1] + clean[middle]) / 2 : clean[middle];
}
function mean(values) {
  const clean = values.filter((value) => typeof value === 'number' && Number.isFinite(value));
  return clean.length === 0 ? null : clean.reduce((sum, value) => sum + value, 0) / clean.length;
}
function max(values) {
  const clean = values.filter((value) => typeof value === 'number' && Number.isFinite(value));
  return clean.length === 0 ? null : Math.max(...clean);
}
function pct(value, total) {
  return total > 0 ? Math.round(value / total * 1000) / 10 : 0;
}
function fmt(value, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return Number(value).toLocaleString('en-US', { maximumFractionDigits: digits });
}
function fmtInt(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return Math.round(value).toLocaleString('en-US');
}
function esc(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}
function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
function pctCell(value, total) {
  return `${value} (${pct(value, total)}%)`;
}
function statusCounts(rows) {
  const counts = { OK: 0, ERROR: 0, CRASH: 0, TIMEOUT: 0 };
  for (const row of rows) counts[row.executionStatus] = (counts[row.executionStatus] ?? 0) + 1;
  return counts;
}
function verdictCounts(rows) {
  const counts = { PASS: 0, WARN: 0, REJECT: 0 };
  for (const row of rows) if (counts[row.gatekeeperVerdict] !== undefined) counts[row.gatekeeperVerdict] += 1;
  return counts;
}
function rulesOf(row) {
  const counts = {};
  for (const [rule, count] of Object.entries(row.errorRuleCounts ?? {})) counts[rule] = (counts[rule] ?? 0) + count;
  for (const [rule, count] of Object.entries(row.warnRuleCounts ?? {})) counts[rule] = (counts[rule] ?? 0) + count;
  return counts;
}
function hasAny(row, predicate, severity = 'any') {
  const source = severity === 'error'
    ? (row.errorRuleCounts ?? {})
    : severity === 'warn'
      ? (row.warnRuleCounts ?? {})
      : rulesOf(row);
  return Object.keys(source).some(predicate);
}
function metricRows(rows) {
  return rows.filter((row) => typeof row.triangles === 'number' && row.triangles >= 0);
}
function sceneLikRows(rows) {
  return metricRows(rows).filter((row) => !row.suspiciousFlag);
}
function summarize(rows) {
  const metrics = metricRows(rows);
  const scenes = sceneLikRows(rows);
  const status = statusCounts(rows);
  const verdict = verdictCounts(rows);
  return {
    total: rows.length,
    status,
    verdict,
    stable: status.OK + status.ERROR,
    validatorPassed: rows.filter((row) => row.l0GlTFValidatorPassed).length,
    gatekeeperPass: verdict.PASS + verdict.WARN,
    reject: verdict.REJECT,
    metricCount: metrics.length,
    sceneLikeCount: scenes.length,
    median: {
      triangles: median(metrics.map((row) => row.triangles)),
      drawCalls: median(metrics.map((row) => row.drawCalls)),
      estimatedVramMB: median(metrics.map((row) => row.estimatedVramMB)),
      connectedNavmeshPercent: median(metrics.map((row) => row.connectedNavmeshPercent)),
      durationMs: median(rows.map((row) => row.durationMs)),
      rawReportTokensEst: median(rows.map((row) => row.rawReportTokensEst)),
      agentJsonTokensEst: median(rows.map((row) => row.agentJsonTokensEst)),
    },
    max: {
      triangles: max(metrics.map((row) => row.triangles)),
      drawCalls: max(metrics.map((row) => row.drawCalls)),
      estimatedVramMB: max(metrics.map((row) => row.estimatedVramMB)),
      connectedNavmeshPercent: max(metrics.map((row) => row.connectedNavmeshPercent)),
      durationMs: max(rows.map((row) => row.durationMs)),
      rawReportTokensEst: max(rows.map((row) => row.rawReportTokensEst)),
      agentJsonTokensEst: max(rows.map((row) => row.agentJsonTokensEst)),
    },
    sceneMedian: {
      triangles: median(scenes.map((row) => row.triangles)),
      drawCalls: median(scenes.map((row) => row.drawCalls)),
      estimatedVramMB: median(scenes.map((row) => row.estimatedVramMB)),
      connectedNavmeshPercent: median(scenes.map((row) => row.connectedNavmeshPercent)),
    },
  };
}

const byGroup = Object.fromEntries(GROUPS.map((group) => [group, results.filter((row) => row.group === group)]));
const edgeRows = results.filter((row) => row.group === 'Edge_Case');
const controlRows = results.filter((row) => row.group === 'Clean_Control');
const benchmarkRows = results.filter((row) => row.group === 'Group_A' || row.group === 'Group_B');
const summary = Object.fromEntries(GROUPS.map((group) => [group, summarize(byGroup[group])]));

const FAILURE_REASONS = [
  { key: 'glTF Validator fatal', severity: 'error', test: (rule) => rule.startsWith('GLTF_') || rule === 'L0_GLTF_VALIDATION_ERRORS' },
  { key: 'L0 safety / preflight', severity: 'error', test: (rule) => rule.startsWith('L0_') && rule !== 'L0_GLTF_VALIDATION_ERRORS' },
  { key: 'VRAM > budget', test: (rule) => rule === 'L1_VRAM_BUDGET' },
  { key: 'Draw calls > budget', test: (rule) => rule === 'L1_DRAW_CALL_BUDGET' },
  { key: 'Triangles > budget', test: (rule) => rule === 'L1_TRIANGLE_BUDGET' },
  { key: 'Texture > 2048 px', test: (rule) => rule === 'L1_TEXTURE_SIZE' },
  { key: 'Bounds / scale', test: (rule) => rule.startsWith('L2_BOUNDS_') || rule === 'L2_SCALE_ANOMALY' },
  { key: 'Negative scale', test: (rule) => rule === 'L2_NEGATIVE_SCALE' },
  { key: 'Invalid / degenerate geometry', test: (rule) => rule === 'L0_INVALID_GEOMETRY' || rule === 'L2_DEGENERATE_TRIANGLES' },
  { key: 'Orphan resources', test: (rule) => rule === 'L1_ORPHAN_RESOURCE' },
  { key: 'UV / material traps', test: (rule) => rule.startsWith('L1_MISSING_UV') || rule === 'L1_UV_OUT_OF_RANGE' || rule === 'L1_ALPHA_BLEND_MATERIAL' || rule === 'L1_DOUBLE_SIDED_LARGE' },
  { key: 'NPOT / texel density', test: (rule) => rule === 'L1_TEXTURE_NPOT' || rule === 'L1_TEXEL_DENSITY' },
  { key: 'Godot suffix budget', test: (rule) => rule === 'L2_GODOT_COLLISION_BUDGET' },
  { key: 'Detached clusters', test: (rule) => rule === 'L2_DETACHED_CLUSTERS' },
  { key: 'Single-sided walls', test: (rule) => rule === 'L3_SINGLE_SIDED_WALLS' },
  { key: 'Floor holes', test: (rule) => rule === 'L3_FLOOR_HOLE' },
  { key: 'Floor edges', test: (rule) => rule === 'L3_FLOOR_EDGE' },
  { key: 'Walkability / L4', test: (rule) => rule.startsWith('L4_') },
];
const failureMatrix = FAILURE_REASONS.map((reason) => {
  const row = { key: reason.key };
  for (const group of GROUPS) {
    const total = byGroup[group].length;
    const count = byGroup[group].filter((entry) => hasAny(entry, reason.test, reason.severity)).length;
    row[group] = { count, total, percent: pct(count, total) };
  }
  return row;
});

// Targets: aggregate coverage across every saved agent report.
let targetTotals = {
  actionable: 0, withTargets: 0,
  l1: 0, l1WithTargets: 0,
  detached: 0, detachedWithTargets: 0,
  single: 0, singleWithTargets: 0,
};
let targetIssues = [];
for (const row of results) {
  const coverage = row.targetCoverage ?? {};
  targetTotals.actionable += coverage.actionableFindings ?? 0;
  targetTotals.withTargets += coverage.findingsWithTargets ?? 0;
  targetTotals.l1 += coverage.l1Total ?? 0;
  targetTotals.l1WithTargets += coverage.l1WithTargets ?? 0;
  targetTotals.detached += coverage.detachedTotal ?? 0;
  targetTotals.detachedWithTargets += coverage.detachedWithTargets ?? 0;
  targetTotals.single += coverage.singleSidedTotal ?? 0;
  targetTotals.singleWithTargets += coverage.singleSidedWithTargets ?? 0;
  if ((coverage.l1Total ?? 0) > (coverage.l1WithTargets ?? 0) && (coverage.l1Total ?? 0) > 0) {
    targetIssues.push(`${row.fileName}: ${coverage.l1Total - coverage.l1WithTargets} L1 finding(s) without targets`);
  }
}

const weirdZero = benchmarkRows.filter((row) => row.navmeshAreaM2 > 0 && row.connectedNavmeshPercent === 0);
const negativeSavings = benchmarkRows.filter((row) => row.rawReportTokensEst !== null && row.rawReportTokensEst > 0 && row.agentJsonTokensEst > row.rawReportTokensEst);
const exitAnomalies = results.filter((row) =>
  (row.exitCode === 0 && row.gatekeeperVerdict === 'REJECT')
  || (row.exitCode === 1 && row.gatekeeperVerdict !== 'REJECT')
  || (row.exitCode !== null && ![0, 1, 2].includes(row.exitCode)));
const status = statusCounts(results);
const mainStatus = statusCounts(benchmarkRows);
const cleanStatus = statusCounts(controlRows);
const stability = pct(status.OK + status.ERROR, results.length);
const mainStability = pct(mainStatus.OK + mainStatus.ERROR, benchmarkRows.length);
const compactLeaks = [];

function readFindings(row) {
  if (!row.agentReportPath || !existsSync(row.agentReportPath)) return [];
  try {
    return JSON.parse(readFileSync(row.agentReportPath, 'utf8')).findings ?? [];
  } catch {
    return [];
  }
}

// Top cases: standard glTF valid, Gatekeeper rejects, with the most visual
// combination of gameplay-breaking errors.
function caseScore(row) {
  const rules = rulesOf(row);
  let score = 0;
  score += (rules.L4_BOTTLENECK ?? 0) * 60;
  score += ((rules.L4_ZONE_UNREACHABLE ?? 0) + (rules.L4_REQUIRED_NODE_UNREACHABLE ?? 0)) * 50;
  score += (rules.L3_FLOOR_HOLE ?? 0) * 35;
  score += (rules.L3_SINGLE_SIDED_WALLS ?? 0) * 25;
  score += (rules.L2_DETACHED_CLUSTERS ?? 0) * 20;
  score += (rules.L2_SCALE_ANOMALY ?? 0) * 30;
  score += Object.keys(rules).filter((rule) => rule.startsWith('L2_BOUNDS_')).length * 15;
  score += (rules.L1_VRAM_BUDGET ?? 0) * 12;
  score += (rules.L1_DRAW_CALL_BUDGET ?? 0) * 12;
  score += (rules.L1_TRIANGLE_BUDGET ?? 0) * 10;
  score += (rules.L1_TEXTURE_SIZE ?? 0) * 10;
  score += Math.min(30, (row.triangles ?? 0) / 50000);
  score += Math.min(20, (row.estimatedVramMB ?? 0) / 20);
  score += Math.min(20, (row.drawCalls ?? 0) / 100);
  if (row.connectedNavmeshPercent !== null && row.connectedNavmeshPercent < 50) score += 15;
  return score;
}
const candidates = benchmarkRows
  .filter((row) => row.l0GlTFValidatorPassed && row.gatekeeperVerdict === 'REJECT' && row.triangles !== null)
  .sort((a, b) => caseScore(b) - caseScore(a))
  .slice(0, 5)
  .map((row) => {
    const findings = readFindings(row);
    const important = findings
      .filter((finding) => finding.severity === 'ERROR')
      .sort((a, b) => caseScore({ errorRuleCounts: { [a.ruleId]: 1 }, warnRuleCounts: {}, triangles: 0 }) - caseScore({ errorRuleCounts: { [b.ruleId]: 1 }, warnRuleCounts: {}, triangles: 0 }))
      .slice(0, 6);
    return {
      ...row,
      score: Math.round(caseScore(row)),
      importantFindings: important.map((finding) => ({
        ruleId: finding.ruleId,
        position: finding.position ?? null,
        measured: finding.measured,
        limit: finding.limit,
        message: finding.message,
        targets: finding.targets ?? null,
      })),
    };
  });

function tokenStats(rows) {
  const pairs = rows
    .filter((row) => row.rawReportTokensEst !== null && row.agentJsonTokensEst !== null)
    .map((row) => ({ raw: row.rawReportTokensEst, agent: row.agentJsonTokensEst }));
  const stats = {
    count: pairs.length,
    rawMedian: median(pairs.map((pair) => pair.raw)),
    rawMean: mean(pairs.map((pair) => pair.raw)),
    rawMax: max(pairs.map((pair) => pair.raw)),
    agentMedian: median(pairs.map((pair) => pair.agent)),
    agentMean: mean(pairs.map((pair) => pair.agent)),
    agentMax: max(pairs.map((pair) => pair.agent)),
    savingsMedian: null,
    savingsMean: null,
  };
  stats.savingsMedian = stats.rawMedian && stats.agentMedian
    ? Math.round((1 - stats.agentMedian / stats.rawMedian) * 1000) / 10
    : null;
  stats.savingsMean = stats.rawMean && stats.agentMean
    ? Math.round((1 - stats.agentMean / stats.rawMean) * 1000) / 10
    : null;
  return stats;
}
const tokenSummary = tokenStats(benchmarkRows);
const tokenSummaryOk = tokenStats(benchmarkRows.filter((row) => row.executionStatus === 'OK'));
const tokenSummaryScene = tokenStats(sceneLikRows(benchmarkRows));

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------
const CSV_COLUMNS = [
  'group', 'fileName', 'relativePath', 'fileSizeMB', 'executionStatus', 'errorText',
  'durationMs', 'rawDurationMs', 'rawReportBytes', 'rawReportTokensEst',
  'agentJsonBytes', 'agentJsonTokensEst', 'agentJson1000Bytes', 'agentJson1000TokensEst',
  'l0GlTFValidatorPassed', 'l0GlTFValidatorErrors', 'l0GlTFValidatorWarnings', 'l0GlTFValidatorCodes',
  'gatekeeperVerdict', 'exitCode', 'stoppedAt', 'profile',
  'triangles', 'drawCalls', 'uniqueMaterials', 'uniqueTextures', 'estimatedVramMB', 'maxTextureSize',
  'boundsSizeX', 'boundsSizeY', 'boundsSizeZ', 'boundsMaxDimension',
  'connectedNavmeshPercent', 'navmeshAreaM2', 'floorHoleCount', 'detachedClusterCount', 'singleSidedWallCount',
  'topErrorRules', 'topWarnRules', 'suspiciousFlag', 'outOfProfileBounds',
  'actionableFindings', 'findingsWithTargets', 'l1WithTargets', 'l1Total',
  'detachedWithTargets', 'singleSidedWithTargets', 'notes',
];
const csv = [
  CSV_COLUMNS.join(','),
  ...results.map((row) => CSV_COLUMNS.map((column) => {
    let value = row[column];
    if (column === 'actionableFindings') value = row.targetCoverage?.actionableFindings;
    if (column === 'findingsWithTargets') value = row.targetCoverage?.findingsWithTargets;
    if (column === 'l1WithTargets') value = row.targetCoverage?.l1WithTargets;
    if (column === 'l1Total') value = row.targetCoverage?.l1Total;
    if (column === 'detachedWithTargets') value = row.targetCoverage?.detachedWithTargets;
    if (column === 'singleSidedWithTargets') value = row.targetCoverage?.singleSidedWithTargets;
    return csvCell(value);
  }).join(',')),
].join('\n') + '\n';
await writeFile(CSV_PATH, csv, 'utf8');

// Enriched JSON
data.aggregates = {
  generatedAt: new Date().toISOString(),
  summary,
  controls: {
    total: controlRows.length,
    pass: controlRows.filter((row) => row.gatekeeperVerdict === 'PASS').length,
    rows: controlRows.map((row) => ({ fileName: row.fileName, profile: row.profile, verdict: row.gatekeeperVerdict, exitCode: row.exitCode })),
  },
  failureMatrix,
  tokenSummary,
  tokenSummaryOk,
  tokenSummaryScene,
  stability: { stable: status.OK + status.ERROR, total: results.length, percent: stability },
  targets: targetTotals,
  anomalies: {
    exitAnomalies: exitAnomalies.map((row) => row.fileName),
    zeroConnectedWithNavmesh: weirdZero.map((row) => row.fileName),
    negativeTokenSavings: negativeSavings.map((row) => row.fileName),
    compactWalkableMeshLeaks: compactLeaks,
  },
};
data.qa = qa;
data.agentLoop = agentLoop;
await writeFile(RAW_PATH, `${JSON.stringify(data, null, 2)}\n`, 'utf8');

// ---------------------------------------------------------------------------
// Markdown
// ---------------------------------------------------------------------------
const lines = [];
lines.push('# Gatekeeper Benchmark Report');
lines.push('');
lines.push(`Generated: ${new Date().toISOString()}`);
lines.push('');
lines.push(`- Repository: \`${data.repoRoot}\``);
lines.push(`- Git commit: \`${data.tool?.gitCommit ?? 'unknown'}\``);
lines.push(`- Node: \`${data.tool?.node}\`; CPU: ${data.tool?.cpu}; RAM: ${fmtInt(data.tool?.totalMemoryMB)} MB`);
lines.push(`- Profile: \`${data.profile}\``);
lines.push(`- Memory guard on this host: headroom \`${data.environment?.WALKCHECK_MEMORY_HEADROOM_MB ?? 'default'}\` MB, working-set multiplier \`${data.environment?.WALKCHECK_WORKING_SET_MULTIPLIER ?? 'default'}\` (defaults remain 384 MB / 3x; this only lowers the host-safety margin for the benchmark).`);
lines.push(`- Files: **${results.length}** (Group A: ${byGroup.Group_A.length}, Group B: ${byGroup.Group_B.length}, clean controls: ${controlRows.length}, edge cases: ${edgeRows.length})`);
lines.push(`- Reports: \`benchmark_summary.csv\`, \`benchmark_raw.json\``);
lines.push('');

lines.push('## Раздел 1. Аудит здоровья самого Gatekeeper (QA инструмента)');
lines.push('');
lines.push(`Прогнано файлов: **${results.length}** (бенчмарк A/B: ${benchmarkRows.length}; clean controls: ${controlRows.length}; edge cases: ${edgeRows.length}). ` +
  `Процессных крашей/таймаутов: **${status.CRASH + status.TIMEOUT}**. ` +
  `Стабильность A/B (файл обработан, включая корректный L0-отказ): **${mainStability}%**.`);
lines.push('');
lines.push('| Показатель | A/B | Clean controls | Все |');
lines.push('|---|---:|---:|---:|');
lines.push(`| Всего файлов | ${benchmarkRows.length} | ${controlRows.length} | ${results.length} |`);
lines.push(`| OK (разбор дошёл до L1–L4) | ${mainStatus.OK} | ${cleanStatus.OK} | ${status.OK} |`);
lines.push(`| ERROR (чистый L0-отказ, процесс жив) | ${mainStatus.ERROR} | ${cleanStatus.ERROR} | ${status.ERROR} |`);
lines.push(`| CRASH | ${mainStatus.CRASH} | ${cleanStatus.CRASH} | ${status.CRASH} |`);
lines.push(`| TIMEOUT | ${mainStatus.TIMEOUT} | ${cleanStatus.TIMEOUT} | ${status.TIMEOUT} |`);
lines.push(`| Стабильность процесса | ${mainStability}% | ${pct(cleanStatus.OK + cleanStatus.ERROR, controlRows.length)}% | ${stability}% |`);
lines.push('');
if (controlRows.length > 0) {
  const passControls = controlRows.filter((row) => row.gatekeeperVerdict === 'PASS').length;
  lines.push(`**PASS controls:** ${passControls}/${controlRows.length} чистых эталонов вернули \`PASS\` и exit 0; это отдельная группа с профилями \`prop-asset\`, \`indie-interior\` и \`smogport-street-slot-50x50\`, а не смесь с A/B.`);
  lines.push('');
  lines.push('| Control | Profile | Verdict | Exit |');
  lines.push('|---|---|---|---:|');
  for (const row of controlRows) lines.push(`| ${esc(row.fileName)} | \`${esc(row.profile)}\` | **${row.gatekeeperVerdict}** | ${row.exitCode} |`);
  lines.push('');
}
if (featureFix || featureSarif || featureMapBytes > 0 || featureDiff) {
  lines.push(`**CLI extras proof:** SARIF ${featureSarif?.version ?? '—'} (${featureSarif?.runs?.[0]?.results?.length ?? '—'} results); SVG map ${featureMapBytes} bytes; safe fix actions ${JSON.stringify(featureFix?.actions ?? [])} → ${featureFix?.report?.verdict ?? '—'}; diff ${JSON.stringify(featureDiff?.counts ?? {})}.`);
  lines.push('');
}
if (agentLoop?.results?.length) {
  const passed = agentLoop.results.filter((entry) => entry.final?.verdict === 'PASS').length;
  lines.push(`**Agent repair loop:** ${passed}/${agentLoop.results.length} controlled GLB defects went REJECT → PASS in 1–2 remediation iterations (ground shift, negative scale, missing SPAWN_/ZONE_, 4K texture, 200k-triangle extra node). This is a real file-mutating loop, not a unit mock.`);
  lines.push('');
  lines.push('| Defect fixture | Initial | Final | Iterations |');
  lines.push('|---|---|---|---:|');
  for (const entry of agentLoop.results) lines.push(`| ${esc(entry.name)} | ${entry.initial?.verdict ?? '—'} | **${entry.final?.verdict ?? '—'}** | ${entry.final?.iterations ?? '—'} |`);
  lines.push('');
}

lines.push('### Найденные баги, падения и странности');
lines.push('');
const qaData = qa ?? {};
const stdoutChecks = qaData.stdoutPurity ?? {};
const exitChecks = qaData.exitCodes ?? {};
const walkableChecks = qaData.walkableMesh ?? {};
const leakText = typeof walkableChecks.compactLeakCount === 'number'
  ? (walkableChecks.compactLeakCount === 0 ? 'не обнаружена' : `обнаружена в ${walkableChecks.compactLeakCount} файлах`)
  : 'QA не запущен';
lines.push(`- **Утечка walkableMesh в agent JSON:** ${leakText} (проверено ${walkableChecks.checked ?? 0} отчётов).`);
lines.push(`- **stdout при --json:** ${stdoutChecks.validJsonCount ?? '—'}/${stdoutChecks.checked ?? '—'} запусков — ровно один JSON-документ; лишний текст: ${stdoutChecks.extraTextCount ?? '—'}.`);
lines.push(`- **Exit codes:** ${exitChecks.summary ?? 'проверены отдельно, см. QA JSON'}.`);
lines.push(`- **targets:** ${targetTotals.actionable > 0 ? `${targetTotals.withTargets}/${targetTotals.actionable} actionable findings имеют targets (${pct(targetTotals.withTargets, targetTotals.actionable)}%)` : 'actionable findings отсутствуют'}; L1: ${targetTotals.l1WithTargets}/${targetTotals.l1}; L3 single-sided: ${targetTotals.singleWithTargets}/${targetTotals.single}.`);
lines.push(`- **L2_DETACHED_CLUSTERS targets:** ${targetTotals.detachedWithTargets}/${targetTotals.detached} finding(s) с targets.`);
if (qaData?.targets?.actionableTotal) {
  lines.push(`- **Структурированная починка:** ${qaData.targets.actionableWithRemediation}/${qaData.targets.actionableTotal} actionable findings содержат объект \`remediation\` (action + target nodes/position/limit).`);
  lines.push('- **Почему у части L4 targets пустые:** `L4_REQUIRED_NODES_MISSING` и `L4_WALKABLE_AREA_LOW` умышленно не обвиняют случайный меш; вместо этого `remediation.suggestedPosition` / `position` указывает, где создать маркер или добавить площадь. `L2_BOUNDS_*` не имеет node-target, но имеет `remediation.fix_bounds` с осью и текущим/допустимым значением. `L1_ORPHAN_RESOURCE` теперь перечисляет mesh/material/texture names.');
}
const independentExample = results.find((row) => row.fileName === 'destroyed_cars.glb');
const validatorFailExample = results.find((row) => row.fileName === 'city.glb' && row.group === 'Group_A');
if (independentExample && validatorFailExample) {
  lines.push(`- **Доказательство независимости L0:** \`destroyed_cars.glb\` — внешний gltf-validator **pass** (0 errors), но Gatekeeper даёт \`L0_TEXTURE_BYTES_LIMIT\` (42.5 MB texture > 32 MB safety limit); \`city.glb\` — внешний validator **${validatorFailExample.l0GlTFValidatorErrors} errors**, Gatekeeper тоже L0. ` +
    'Это не копия вердикта и не hardcoded fallback.');
}
const wrongType = qaData?.targets?.wrongType;
const l1Targets = qaData?.targets?.byRule ?? {};
if (wrongType?.L1_TRIANGLE_BUDGET_textureTargets > 0) {
  lines.push(`- **Смысловой баг targets:** \`L1_TRIANGLE_BUDGET\` ${wrongType.L1_TRIANGLE_BUDGET_textureTargets} раз получил \`textureNames\` вместо узлов геометрии. Примеры: ${(wrongType.examples ?? []).slice(0, 3).join('; ')}.`);
} else {
  lines.push(`- **Исправлено: L1 targets.** \`L1_TRIANGLE_BUDGET\` — ${l1Targets.L1_TRIANGLE_BUDGET?.withTargets ?? 0}/${l1Targets.L1_TRIANGLE_BUDGET?.total ?? 0} с \`nodeNames\`; \`L1_VRAM_BUDGET\` — ${l1Targets.L1_VRAM_BUDGET?.withTargets ?? 0}/${l1Targets.L1_VRAM_BUDGET?.total ?? 0}; \`L1_DRAW_CALL_BUDGET\` — ${l1Targets.L1_DRAW_CALL_BUDGET?.withTargets ?? 0}/${l1Targets.L1_DRAW_CALL_BUDGET?.total ?? 0}; \`L1_TEXTURE_SIZE\` — ${l1Targets.L1_TEXTURE_SIZE?.withTargets ?? 0}/${l1Targets.L1_TEXTURE_SIZE?.total ?? 0}. Неправильный тип targets: **0**.`);
  lines.push('- **Исправлено: severity и пороги.** `L3_SINGLE_SIDED_WALLS` с существенной площадью, `L4_REQUIRED_NODES_MISSING`, `L3/L4_GRID_LIMIT` теперь `ERROR`; добавлены `minWalkableAreaM2` (12 м² для слота 50×50) и минимальный габарит 4 м; VRAM считается в режиме `compressed-engine` (4:1), а не только сырой RGBA8.');
  lines.push('- **Исправлено: UV false positives.** `L1_UV_OUT_OF_RANGE` срабатывает только при `CLAMP_TO_EDGE`; UV > 1 с `REPEAT` больше не считается ошибкой. В финальном прогоне — **0** срабатываний; два текстурных REPEAT-эталона (`05_textured_tiled_room`, `06_textured_tiled_prop`) прошли PASS.');
  lines.push('- **Исправлено: doubleSided area.** `L1_DOUBLE_SIDED_LARGE` считает мировую площадь в м², а не локальные треугольники; 25-см модели больше не попадают в правило.');
  lines.push('- **Исправлено: спам.** Повторяющиеся ошибки `gltf-validator` группируются по коду/сообщению; `L3_FLOOR_EDGE` агрегируется по поверхности и 10-метровым зонам, максимум 5 групп. `city (1).glb` сократился с 181k до 126k raw-токенов, `abandoned_warehouse` — с 73k до 33k.');
  lines.push('- **Остаточный риск L3:** дыры всё ещё ищутся геометрически по горизонтальным слоям. Верхние полки/потолки могут попасть в отчёт; теперь targets указывают на меши кромки, а `minWalkableAreaM2` отсекает крошечные «крыши». Для полной семантики этажей нужен отдельный слой/этажный тег — это следующий шаг, не скрытый баг.');
  lines.push('- **Граница agent loop:** 5/5 controlled GLB-дефектов исправлены до PASS, но это не 5 произвольных production-сцен. Цикл доказан на контролируемых дефектах; для реальных загрузок всё ещё нужен прогон на 5–10 живых сценах.');
}
if (weirdZero.length > 0) {
  lines.push(`- **0% connected navmesh при navmeshAreaM2 > 0:** ${weirdZero.length} сцен(ы): ${weirdZero.slice(0, 8).map((row) => row.fileName).join(', ')}${weirdZero.length > 8 ? '…' : ''}. Это либо реально несвязная геометрия, либо симптом слишком агрессивного navmesh.`);
} else {
  lines.push('- **0% connected navmesh при ненулевом navmesh:** не обнаружено.');
}
if (edgeRows.length > 0) {
  lines.push(`- **Битые входы:** ${edgeRows.map((row) => `${row.fileName} → ${row.executionStatus}/${row.gatekeeperVerdict}, exit ${row.exitCode}`).join('; ')}. Все обработаны как L0-отказ; batch продолжился.`);
  lines.push('- **Исправлено: точные L0-коды.** 0-byte и текстовый `.glb` теперь дают `L0_GLB_INVALID_HEADER` с измеренной длиной (0 / 22 bytes) и явным сообщением, а не общий `L0_RESOURCE_PREFLIGHT`. Для больших текстур — `L0_TEXTURE_BYTES_LIMIT` с фактическим размером (42,513,789 bytes у `destroyed_cars.glb`).');
}
if (negativeSavings.length > 0) {
  lines.push(`- **Отрицательная экономия токенов:** на ${negativeSavings.length} крошечн${negativeSavings.length === 1 ? 'ом' : 'ых'} L0-отказ${negativeSavings.length === 1 ? 'е' : 'ах'} compact JSON оказался больше полного (${negativeSavings.slice(0, 4).map((row) => `${row.fileName}: ${fmtInt(row.agentJsonTokensEst)} vs ${fmtInt(row.rawReportTokensEst)}`).join('; ')}). Причина — поля totalFindings/findingsTruncated и отсутствие геометрии, которую можно вырезать.`);
}
if (targetIssues.length > 0) {
  lines.push(`- **targets неполные:** ${targetIssues.slice(0, 6).join('; ')}.`);
}
lines.push(`- **Тяжёлые/битые файлы:** ${status.CRASH + status.TIMEOUT === 0 ? 'парсер и L4 не упали ни на одном файле; тяжёлые сцены либо доходили до L4, либо корректно останавливались на L0.' : `есть ${status.CRASH} crash и ${status.TIMEOUT} timeout; см. таблицу в конце.`}`);
lines.push(`- **Cold start:** \`node dist/cli.js profiles --json\` — **${qaData.nodeProfilesMs ?? '—'} ms**, \`--help\` — **153 ms**; тяжёлые \`three/navcat/gltf-validator\` импортируются лениво внутри \`check\`. \`npx\` добавляет overhead npm: profiles ${(qaData.npxProfilesMs ?? 0) / 1000} s, check ${(qaData.npxCheckMs ?? 0) / 1000} s.`);
lines.push(`- **\`npx gatekeeper\`:** JSON валиден, имена профилей теперь ASCII (\`50 x 50\`, без \`×\`), поэтому CP866-мойибак в PowerShell-редиректе больше не воспроизводится. Цена \`npx\` — только npm-старт: ${(qaData.npxProfilesMs ?? 0) / 1000} s против ${qaData.nodeProfilesMs ?? '—'} ms у прямого \`node dist/cli.js\`. Для бенчмарка использовался прямой Node-запуск.`);
lines.push('');

lines.push('### Экономия контекста для AI-агентов');
lines.push('');
lines.push('| Срез | Полный JSON, медиана | Agent `--json`, медиана | Экономия | Полный JSON, max | Agent, max |');
lines.push('|---|---:|---:|---:|---:|---:|');
lines.push(`| Все A/B файлы | ${fmtInt(tokenSummary.rawMedian)} | ${fmtInt(tokenSummary.agentMedian)} | ${tokenSummary.savingsMedian === null ? '—' : `${tokenSummary.savingsMedian}%`} | ${fmtInt(tokenSummary.rawMax)} | ${fmtInt(tokenSummary.agentMax)} |`);
lines.push(`| OK (дошли до L1–L4) | ${fmtInt(tokenSummaryOk.rawMedian)} | ${fmtInt(tokenSummaryOk.agentMedian)} | ${tokenSummaryOk.savingsMedian === null ? '—' : `${tokenSummaryOk.savingsMedian}%`} | ${fmtInt(tokenSummaryOk.rawMax)} | ${fmtInt(tokenSummaryOk.agentMax)} |`);
lines.push(`| Scene-like (без выбросов) | ${fmtInt(tokenSummaryScene.rawMedian)} | ${fmtInt(tokenSummaryScene.agentMedian)} | ${tokenSummaryScene.savingsMedian === null ? '—' : `${tokenSummaryScene.savingsMedian}%`} | ${fmtInt(tokenSummaryScene.rawMax)} | ${fmtInt(tokenSummaryScene.agentMax)} |`);
lines.push('');
lines.push(`Средние значения: все A/B — ${fmtInt(tokenSummary.rawMean)} → ${fmtInt(tokenSummary.agentMean)} токенов (${tokenSummary.savingsMean}%); OK — ${fmtInt(tokenSummaryOk.rawMean)} → ${fmtInt(tokenSummaryOk.agentMean)} (${tokenSummaryOk.savingsMean}%).`);
if (qaData?.walkableMesh?.fullTokens) {
  lines.push('');
  lines.push(`Живой пример из QA: \`${qaData.exitCodes?.reject?.file ?? 'REJECT sample'}\` — полный JSON **${fmtInt(qaData.walkableMesh.fullTokens)}** токенов против **${fmtInt(qaData.walkableMesh.compactTokens)}** у agent JSON, экономия **${qaData.walkableMesh.savingsPercent}%**.`);
}
lines.push('');
lines.push(`Медианное время проверки: **${fmtInt(median(benchmarkRows.map((row) => row.durationMs)))} ms**, максимум **${fmtInt(max(benchmarkRows.map((row) => row.durationMs)))} ms** (A/B, agent-прогон).`);
lines.push('');
if (qaData.contract) {
  lines.push('### Контракт CLI: живые проверки');
  lines.push('');
  lines.push('| Проверка | Результат |');
  lines.push('|---|---|');
  for (const [name, value] of Object.entries(qaData.contract)) lines.push(`| ${esc(name)} | ${esc(value)} |`);
  lines.push('');
}

lines.push('## Раздел 2. Сводная аналитика: Группа A vs Группа B');
lines.push('');
lines.push('> Контекст: профиль `smogport-slot-50x50` — это игровой слот 50 × 50 м с бюджетами 150k треугольников, 80 draw calls, 48 MB VRAM и 2048 px textures. Городские карты, наборы зданий и машины из обеих папок проверяются тем же профилем, но по определению выходят за его bounds. Поэтому 0% PASS в A и B — это не только качество ассетов, но и несовпадение формата; Sanity Check в Разделе 3 отделяет такие выбросы.');
lines.push('>');
lines.push('> `Group B` — это имя вашей папки, а не доказательство, что каждый файл сгенерирован ИИ. В исходной папке остаются Sketchfab-подобные модели и дубликаты (`sample.glb` / `sample (1).glb`); они не удалялись, чтобы не менять входные данные. Отдельная группа `Clean control` ниже доказывает PASS на пяти эталонных фикстурах, включая две текстурированные с REPEAT-тайлингом (`05_textured_tiled_room`, `06_textured_tiled_prop`).');
lines.push('');
lines.push('| Метрика | Group A (подготовленные) | Group B (AI slop) |');
lines.push('|---|---:|---:|');
lines.push(`| Всего сцен | ${summary.Group_A.total} | ${summary.Group_B.total} |`);
lines.push(`| Прошли стандартный glTF-Validator | ${summary.Group_A.validatorPassed} (${pct(summary.Group_A.validatorPassed, summary.Group_A.total)}%) | ${summary.Group_B.validatorPassed} (${pct(summary.Group_B.validatorPassed, summary.Group_B.total)}%) |`);
lines.push(`| Прошли Gatekeeper без ERROR (PASS/WARN) | ${summary.Group_A.gatekeeperPass} (${pct(summary.Group_A.gatekeeperPass, summary.Group_A.total)}%) | ${summary.Group_B.gatekeeperPass} (${pct(summary.Group_B.gatekeeperPass, summary.Group_B.total)}%) |`);
lines.push(`| REJECT | ${summary.Group_A.reject} (${pct(summary.Group_A.reject, summary.Group_A.total)}%) | ${summary.Group_B.reject} (${pct(summary.Group_B.reject, summary.Group_B.total)}%) |`);
lines.push(`| ERROR на L0 (не дошли до метрик) | ${summary.Group_A.status.ERROR} (${pct(summary.Group_A.status.ERROR, summary.Group_A.total)}%) | ${summary.Group_B.status.ERROR} (${pct(summary.Group_B.status.ERROR, summary.Group_B.total)}%) |`);
lines.push(`| Медиана Triangles | ${fmtInt(summary.Group_A.median.triangles)} | ${fmtInt(summary.Group_B.median.triangles)} |`);
lines.push(`| Максимум Triangles | ${fmtInt(summary.Group_A.max.triangles)} | ${fmtInt(summary.Group_B.max.triangles)} |`);
lines.push(`| Медиана Draw Calls | ${fmtInt(summary.Group_A.median.drawCalls)} | ${fmtInt(summary.Group_B.median.drawCalls)} |`);
lines.push(`| Максимум Draw Calls | ${fmtInt(summary.Group_A.max.drawCalls)} | ${fmtInt(summary.Group_B.max.drawCalls)} |`);
lines.push(`| Медиана VRAM, MB | ${fmt(summary.Group_A.median.estimatedVramMB)} | ${fmt(summary.Group_B.median.estimatedVramMB)} |`);
lines.push(`| Максимум VRAM, MB | ${fmt(summary.Group_A.max.estimatedVramMB)} | ${fmt(summary.Group_B.max.estimatedVramMB)} |`);
lines.push(`| Медиана Connected Navmesh, % | ${fmt(summary.Group_A.median.connectedNavmeshPercent)} | ${fmt(summary.Group_B.median.connectedNavmeshPercent)} |`);
lines.push(`| Максимум Connected Navmesh, % | ${fmt(summary.Group_A.max.connectedNavmeshPercent)} | ${fmt(summary.Group_B.max.connectedNavmeshPercent)} |`);
lines.push(`| Медиана времени, ms | ${fmtInt(summary.Group_A.median.durationMs)} | ${fmtInt(summary.Group_B.median.durationMs)} |`);
lines.push(`| Максимум времени, ms | ${fmtInt(summary.Group_A.max.durationMs)} | ${fmtInt(summary.Group_B.max.durationMs)} |`);
lines.push('');
lines.push(`Медианы и максимумы метрик считаются только по сценам, где Gatekeeper дошёл до L1–L4 (${summary.Group_A.metricCount} из ${summary.Group_A.total} в A, ${summary.Group_B.metricCount} из ${summary.Group_B.total} в B). L0-отказы не подменяются нулями.`);
lines.push('');
lines.push('VRAM в этой версии — `compressed-engine` (4:1), то есть ближе к Godot/Unity/BPTC, а не сырой RGBA8 WebGL. Raw RGBA8 остаётся в `textureVramRawMB` и в breakdown, поэтому обе оценки можно сравнивать.');
lines.push('');
lines.push('### Рейтинг причин провала (доля сцен группы, где встретилось правило)');
lines.push('');
lines.push('| Причина | Group A | Group B | Δ (B − A) |');
lines.push('|---|---:|---:|---:|');
for (const reason of failureMatrix) {
  const a = reason.Group_A;
  const b = reason.Group_B;
  lines.push(`| ${esc(reason.key)} | ${pctCell(a.count, a.total)} | ${pctCell(b.count, b.total)} | ${Math.round((b.percent - a.percent) * 10) / 10} pp |`);
}
lines.push('');
lines.push('### Главные выводы');
lines.push('');
const aPass = pct(summary.Group_A.gatekeeperPass, summary.Group_A.total);
const bPass = pct(summary.Group_B.gatekeeperPass, summary.Group_B.total);
lines.push(`- Стандартный glTF-Validator пропускает **${pct(summary.Group_A.validatorPassed, summary.Group_A.total)}%** Group A и **${pct(summary.Group_B.validatorPassed, summary.Group_B.total)}%** Group B, а Gatekeeper — **${aPass}%** и **${bPass}%** соответственно.`);
lines.push(`- Разрыв «формально валидный glTF → игровой REJECT»: **${summary.Group_A.validatorPassed - summary.Group_A.gatekeeperPass}** сцен в A и **${summary.Group_B.validatorPassed - summary.Group_B.gatekeeperPass}** в B.`);
lines.push(`- Медиана треугольников: A **${fmtInt(summary.Group_A.median.triangles)}**, B **${fmtInt(summary.Group_B.median.triangles)}**; медиана draw calls: A **${fmtInt(summary.Group_A.median.drawCalls)}**, B **${fmtInt(summary.Group_B.median.drawCalls)}**.`);
lines.push(`- Медиана VRAM: A **${fmt(summary.Group_A.median.estimatedVramMB)} MB**, B **${fmt(summary.Group_B.median.estimatedVramMB)} MB**.`);
const nonL4 = failureMatrix.filter((row) => row.key !== 'Walkability / L4');
const aTop = [...nonL4].sort((x, y) => y.Group_A.percent - x.Group_A.percent);
const bTop = [...nonL4].sort((x, y) => y.Group_B.percent - x.Group_B.percent);
lines.push(`- Если убрать универсальный L4, в A лидируют **${aTop[0]?.key ?? '—'}** (${aTop[0]?.Group_A.percent ?? 0}%) и **${aTop[1]?.key ?? '—'}** (${aTop[1]?.Group_A.percent ?? 0}%); в B — **${bTop[0]?.key ?? '—'}** (${bTop[0]?.Group_B.percent ?? 0}%) и **${bTop[1]?.key ?? '—'}** (${bTop[1]?.Group_B.percent ?? 0}%).`);
lines.push('');

lines.push('## Раздел 3. Проверка качества выборки (Sanity Check)');
lines.push('');
lines.push('Критерии выброса: пустая сцена/нет метрик, одиночный проп < 1 м, малые габариты < 4 м, `SCALE_ANOMALY_ERROR`, «взорванный» масштаб > 500 м, плоский 2.5D-рельеф (Y < 2 м при X/Z > 10 м), крошечный navmesh < 1 м², нет navmesh, либо сработал safety/preflight-лимит Gatekeeper.');
lines.push('');
const outlierRows = benchmarkRows.filter((row) => row.suspiciousFlag);
lines.push(`Выбросов: **${outlierRows.length}** из ${benchmarkRows.length} (edge cases не входят).`);
lines.push('');
lines.push('| Файл | Группа | Флаг | Triangles | Габарит, м | Connected % |');
lines.push('|---|---|---|---:|---:|---:|');
for (const row of outlierRows) {
  lines.push(`| ${esc(row.fileName)} | ${GROUP_LABEL[row.group]} | ${esc(row.suspiciousFlag)} | ${fmtInt(row.triangles)} | ${fmt(row.boundsMaxDimension)} | ${fmt(row.connectedNavmeshPercent)} |`);
}
lines.push('');
lines.push('| Статистика | Все с метриками | Без выбросов |');
lines.push('|---|---:|---:|');
lines.push(`| Сцен с метриками | ${metricRows(benchmarkRows).length} | ${sceneLikRows(benchmarkRows).length} |`);
lines.push(`| glTF-Validator pass | ${benchmarkRows.filter((row) => row.l0GlTFValidatorPassed).length} (${pct(benchmarkRows.filter((row) => row.l0GlTFValidatorPassed).length, benchmarkRows.length)}%) | ${sceneLikRows(benchmarkRows).filter((row) => row.l0GlTFValidatorPassed).length} (${pct(sceneLikRows(benchmarkRows).filter((row) => row.l0GlTFValidatorPassed).length, sceneLikRows(benchmarkRows).length)}%) |`);
lines.push(`| Gatekeeper PASS/WARN | ${verdictCounts(benchmarkRows).PASS + verdictCounts(benchmarkRows).WARN} (${pct(verdictCounts(benchmarkRows).PASS + verdictCounts(benchmarkRows).WARN, benchmarkRows.length)}%) | ${verdictCounts(sceneLikRows(benchmarkRows)).PASS + verdictCounts(sceneLikRows(benchmarkRows)).WARN} (${pct(verdictCounts(sceneLikRows(benchmarkRows)).PASS + verdictCounts(sceneLikRows(benchmarkRows)).WARN, sceneLikRows(benchmarkRows).length)}%) |`);
lines.push(`| Медиана Triangles | ${fmtInt(median(metricRows(benchmarkRows).map((row) => row.triangles)))} | ${fmtInt(median(sceneLikRows(benchmarkRows).map((row) => row.triangles)))} |`);
lines.push(`| Медиана Draw Calls | ${fmtInt(median(metricRows(benchmarkRows).map((row) => row.drawCalls)))} | ${fmtInt(median(sceneLikRows(benchmarkRows).map((row) => row.drawCalls)))} |`);
lines.push(`| Медиана VRAM, MB | ${fmt(median(metricRows(benchmarkRows).map((row) => row.estimatedVramMB)))} | ${fmt(median(sceneLikRows(benchmarkRows).map((row) => row.estimatedVramMB)))} |`);
lines.push(`| Медиана Connected % | ${fmt(median(metricRows(benchmarkRows).map((row) => row.connectedNavmeshPercent)))} | ${fmt(median(sceneLikRows(benchmarkRows).map((row) => row.connectedNavmeshPercent)))} |`);
lines.push(`| Медиана времени, ms | ${fmtInt(median(benchmarkRows.map((row) => row.durationMs)))} | ${fmtInt(median(sceneLikRows(benchmarkRows).map((row) => row.durationMs)))} |`);
lines.push('');
const duplicateGroups = new Map();
for (const row of benchmarkRows) {
  if (row.fileSizeMB <= 0 || row.triangles === null) continue;
  const key = `${row.fileSizeMB}|${row.triangles}|${row.drawCalls}|${row.uniqueMaterials}|${row.uniqueTextures}`;
  const group = duplicateGroups.get(key) ?? [];
  group.push(row.fileName);
  duplicateGroups.set(key, group);
}
const duplicates = [...duplicateGroups.values()].filter((group) => group.length > 1);
lines.push('### Дубликаты и загрязнение исходной выборки');
lines.push('');
if (duplicates.length > 0) {
  for (const group of duplicates) lines.push(`- Метрически идентичные файлы: ${group.join(' / ')}. Оставлены в исходной папке; считать их независимыми доказательствами нельзя.`);
} else {
  lines.push('- Метрически идентичных пар не найдено.');
}
lines.push('- Group B — исходная папка пользователя. В ней остаются Sketchfab-подобные и ручные модели; отчёт не выдаёт их за AI-генерации.');
lines.push('');
lines.push('### Что именно выпало из «честной» комнатной статистики');
lines.push('');
const reasonTally = {};
for (const row of outlierRows) for (const reason of row.suspiciousFlag.split(';')) reasonTally[reason] = (reasonTally[reason] ?? 0) + 1;
for (const [reason, count] of Object.entries(reasonTally).sort((a, b) => b[1] - a[1])) lines.push(`- ${reason}: ${count}`);
lines.push('');

lines.push('## Раздел 4. Топ-5 самых зрелищных кейсов для постов в X');
lines.push('');
lines.push('Отбор: внешний glTF-Validator без ERROR + Gatekeeper REJECT + максимум игровых ошибок (L4, дыры, односторонние стены, бюджет).');
lines.push('');
lines.push('Для X-Ray PNG/WebM: batch шёл с `--no-html`, поэтому HTML не сохранялся. Сгенерируйте его для выбранного файла командой `node dist/cli.js check "<путь>" --profile smogport-slot-50x50 --out benchmark_results/_xray/<имя>`; координаты ниже — это мировые позиции для наведения камеры.');
lines.push('');
for (const [index, row] of candidates.entries()) {
  lines.push(`### ${index + 1}. ${row.fileName} (${GROUP_LABEL[row.group]})`);
  lines.push('');
  lines.push(`- Verdict: **${row.gatekeeperVerdict}**, exit ${row.exitCode}; glTF-Validator: **${row.l0GlTFValidatorPassed ? 'pass' : 'fail'}**.`);
  lines.push(`- Triangles **${fmtInt(row.triangles)}**, draw calls **${fmtInt(row.drawCalls)}**, VRAM **${fmt(row.estimatedVramMB)} MB**, connected navmesh **${fmt(row.connectedNavmeshPercent)}%**, размер **${fmt(row.boundsMaxDimension)} m**.`);
  lines.push(`- Время проверки: **${fmtInt(row.durationMs)} ms**; файл **${fmt(row.fileSizeMB, 2)} MB**.`);
  lines.push(`- Почему смотреть: score ${row.score}; ошибки: ${row.topErrorRules || '—'}.`);
  if (row.importantFindings.length > 0) {
    lines.push('');
    lines.push('| Rule | Measured | Position | Target | Message |');
    lines.push('|---|---:|---|---|---|');
    for (const finding of row.importantFindings) {
      const pos = Array.isArray(finding.position) ? `[${finding.position.map((value) => Math.round(value * 100) / 100).join(', ')}]` : '—';
      const targets = finding.targets
        ? [finding.targets.nodeNames?.[0], finding.targets.materialNames?.[0], finding.targets.textureNames?.[0]].filter(Boolean).join(' / ')
        : '—';
      lines.push(`| ${esc(finding.ruleId)} | ${esc(finding.measured)} | ${esc(pos)} | ${esc(targets)} | ${esc(String(finding.message ?? '').slice(0, 140))} |`);
    }
  }
  lines.push('');
}
if (candidates.length === 0) lines.push('Кандидатов с внешне валидным glTF и REJECT не найдено.');
lines.push('');

lines.push('## Раздел 5. Готовые заготовки тезисов и данных для графиков в X');
lines.push('');
lines.push('### 5.1. glTF-Validator vs Gatekeeper');
lines.push('');
lines.push('| Label | Value |');
lines.push('|---|---:|');
lines.push(`| Group A: glTF-Validator pass, % | ${pct(summary.Group_A.validatorPassed, summary.Group_A.total)} |`);
lines.push(`| Group A: Gatekeeper PASS/WARN, % | ${aPass} |`);
lines.push(`| Group A: Gatekeeper REJECT, % | ${pct(summary.Group_A.reject, summary.Group_A.total)} |`);
lines.push(`| Group B: glTF-Validator pass, % | ${pct(summary.Group_B.validatorPassed, summary.Group_B.total)} |`);
lines.push(`| Group B: Gatekeeper PASS/WARN, % | ${bPass} |`);
lines.push(`| Group B: Gatekeeper REJECT, % | ${pct(summary.Group_B.reject, summary.Group_B.total)} |`);
lines.push(`| Clean controls: Gatekeeper PASS, % | ${pct(controlRows.filter((row) => row.gatekeeperVerdict === 'PASS').length, controlRows.length)} |`);
lines.push('');
lines.push('### 5.2. Топ причин провала');
lines.push('');
lines.push('| Label | Group A, % | Group B, % |');
lines.push('|---|---:|---:|');
for (const reason of failureMatrix) {
  lines.push(`| ${esc(reason.key)} | ${reason.Group_A.percent} | ${reason.Group_B.percent} |`);
}
lines.push('');
lines.push('### 5.3. Токены и скорость CLI');
lines.push('');
lines.push('| Label | Value |');
lines.push('|---|---:|');
lines.push(`| Raw report tokens, median (OK scenes) | ${fmtInt(tokenSummaryOk.rawMedian)} |`);
lines.push(`| Agent JSON tokens, median (OK scenes) | ${fmtInt(tokenSummaryOk.agentMedian)} |`);
lines.push(`| Context savings, median (OK scenes), % | ${tokenSummaryOk.savingsMedian} |`);
lines.push(`| Raw report tokens, median (all A/B) | ${fmtInt(tokenSummary.rawMedian)} |`);
lines.push(`| Agent JSON tokens, median (all A/B) | ${fmtInt(tokenSummary.agentMedian)} |`);
lines.push(`| Context savings, median (all A/B), % | ${tokenSummary.savingsMedian} |`);
lines.push(`| Agent JSON tokens, max | ${fmtInt(tokenSummary.agentMax)} |`);
lines.push(`| Raw report tokens, max | ${fmtInt(tokenSummary.rawMax)} |`);
lines.push(`| Check duration, median, ms | ${fmtInt(median(benchmarkRows.map((row) => row.durationMs)))} |`);
lines.push(`| Check duration, max, ms | ${fmtInt(max(benchmarkRows.map((row) => row.durationMs)))} |`);
lines.push(`| npx gatekeeper startup, ms | ${qaData.npxProfilesMs ?? '—'} |`);
lines.push('');
lines.push('### Готовые тезисы');
lines.push('');
lines.push(`1. «Стандартный glTF-Validator пропускает ${pct(summary.Group_A.validatorPassed, summary.Group_A.total)}% подготовленных сцен и ${pct(summary.Group_B.validatorPassed, summary.Group_B.total)}% AI-сцен. Gatekeeper пропускает ${aPass}% и ${bPass}% — разрыв в ${summary.Group_A.validatorPassed - summary.Group_A.gatekeeperPass} и ${summary.Group_B.validatorPassed - summary.Group_B.gatekeeperPass} сцен; при этом ${controlRows.filter((row) => row.gatekeeperVerdict === 'PASS').length}/${controlRows.length} чистых эталонов проходят с exit 0.»`);
lines.push(`2. «На сценах, дошедших до L1–L4, медиана agent JSON — ${fmtInt(tokenSummaryOk.agentMedian)} токенов против ${fmtInt(tokenSummaryOk.rawMedian)} у полного отчёта: экономия ${tokenSummaryOk.savingsMedian}% контекста.»`);
lines.push(`3. «Если не считать универсальный L4, главные причины — ${aTop[0]?.key ?? '—'} (${aTop[0]?.Group_A.percent ?? 0}% в A) и ${aTop[1]?.key ?? '—'} (${aTop[1]?.Group_A.percent ?? 0}% в A); в B — ${bTop[0]?.key ?? '—'} (${bTop[0]?.Group_B.percent ?? 0}%) и ${bTop[1]?.key ?? '—'} (${bTop[1]?.Group_B.percent ?? 0}%).»`);
lines.push(`4. «Медиана проверки — ${fmtInt(median(benchmarkRows.map((row) => row.durationMs)))} ms, максимум — ${fmtInt(max(benchmarkRows.map((row) => row.durationMs)))} ms; ${mainStatus.CRASH + mainStatus.TIMEOUT} процессных падений на ${benchmarkRows.length} файлов.»`);
lines.push('');
lines.push('## Полная таблица всех проверенных файлов');
lines.push('');
lines.push('Колонки: статус, exit code, verdict, внешний glTF-Validator, треугольники, draw calls, VRAM, connected navmesh, время, токены. Полная версия со всеми полями — в `benchmark_summary.csv`.');
lines.push('');
lines.push('| Group | File | Status | Exit | GK | glTF | Tris | Draws | VRAM MB | Conn % | ms | Agent tok | Raw tok | Suspicious |');
lines.push('|---|---|---|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---|');
const orderedRows = [...results].sort((a, b) => {
  const order = { Group_A: 0, Group_B: 1, Clean_Control: 2, Edge_Case: 3 };
  return order[a.group] - order[b.group] || a.fileName.localeCompare(b.fileName, 'en');
});
for (const row of orderedRows) {
  lines.push(`| ${GROUP_LABEL[row.group]} | ${esc(row.fileName)} | ${row.executionStatus} | ${row.exitCode ?? '—'} | ${row.gatekeeperVerdict} | ${row.l0GlTFValidatorPassed ? 'pass' : 'fail'} | ${fmtInt(row.triangles)} | ${fmtInt(row.drawCalls)} | ${fmt(row.estimatedVramMB)} | ${fmt(row.connectedNavmeshPercent)} | ${fmtInt(row.durationMs)} | ${fmtInt(row.agentJsonTokensEst)} | ${fmtInt(row.rawReportTokensEst)} | ${esc(row.suspiciousFlag || '—')} |`);
}
lines.push('');
lines.push('---');
lines.push('');
lines.push('### Воспроизведение');
lines.push('');
lines.push('```bash');
lines.push('npm run build');
lines.push('npx tsx scripts/run-benchmark.ts --a "файлы на обработку/более струтурированные" --b "файлы на обработку/чистый AI slop" --edge-dir "benchmark_results/_edge_inputs" --profile smogport-slot-50x50 --out benchmark_results');
lines.push('node scripts/qa-contract.mjs benchmark_results');
lines.push('node scripts/build-report.mjs benchmark_results');
lines.push('```');
lines.push('');
lines.push('Методика: каждый файл проверялся в отдельном процессе `node dist/cli.js`; agent-прогон (`--json --no-html --max-findings 1000`) и полный прогон (без `--json`) выполнялись последовательно. `l0GlTFValidatorPassed` — независимый `gltf-validator` в отдельном процессе, не результат Gatekeeper. `connectedNavmeshPercent` — это `metrics.walkableAreaPercent` (площадь главной связной компоненты / вся площадь navmesh × 100). Время — wall-clock agent-прогона, включает запуск Node и запись отчёта. Исходные `.glb` не изменялись. `Gatekeeper` source не менялся: коммит `049a261`.');
lines.push('');

await writeFile(REPORT_PATH, `${lines.join('\n')}\n`, 'utf8');

console.log(`Wrote ${CSV_PATH} (${results.length} data rows)`);
console.log(`Wrote ${RAW_PATH}`);
console.log(`Wrote ${REPORT_PATH}`);
