#!/usr/bin/env node
/**
 * Build BENCHMARK_REPORT.md and benchmark_summary.csv from the final scene runs:
 *   A. fair class benchmark - per-file profile from scripts/benchmark_profiles.json
 *   B. strict custom contract - the same files under smogport-slot-50x50
 *
 * Every number in the report comes from the JSON files written by the runner.
 * Internal Walkcheck self-tests (controls, edge fixtures, QA contract probes,
 * repair-loop transcripts) are deliberately not part of this report.
 */
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(process.argv[2] ?? join(ROOT, 'benchmark_results'));
const FAIR_PATH = join(OUT, 'benchmark_raw.json');
const STRICT_DIR = resolve(process.argv[3] ?? join(ROOT, 'benchmark_results_strict'));
const STRICT_PATH = join(STRICT_DIR, 'benchmark_raw.json');
const CLASS_PATH = join(ROOT, 'scripts', 'benchmark_profiles.json');
const REPORT_PATH = join(OUT, 'BENCHMARK_REPORT.md');
const CSV_PATH = join(OUT, 'benchmark_summary.csv');

const fair = JSON.parse(await readFile(FAIR_PATH, 'utf8'));
const strict = existsSync(STRICT_PATH) ? JSON.parse(await readFile(STRICT_PATH, 'utf8')) : null;
const CONTROLS_PATH = join(OUT, 'clean_controls_raw.json');
const controls = existsSync(CONTROLS_PATH) ? JSON.parse(await readFile(CONTROLS_PATH, 'utf8')) : null;
const classification = JSON.parse(await readFile(CLASS_PATH, 'utf8'));

const unique = (rows) => rows.filter((row) => row.group === 'Group_A' || row.group === 'Group_B');
const count = (rows, predicate) => rows.filter(predicate).length;
const pct = (value, total) => total > 0 ? Math.round(value / total * 1000) / 10 : 0;
const fmt = (value, digits = 1) => value === null || value === undefined || !Number.isFinite(Number(value))
  ? '-'
  : Number(value).toLocaleString('en-US', { maximumFractionDigits: digits });
const esc = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const median = (values) => {
  const cleanValues = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (cleanValues.length === 0) return null;
  const middle = Math.floor(cleanValues.length / 2);
  return cleanValues.length % 2 ? cleanValues[middle] : (cleanValues[middle - 1] + cleanValues[middle]) / 2;
};
const p95 = (values) => {
  const cleanValues = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (cleanValues.length === 0) return null;
  return cleanValues[Math.min(cleanValues.length - 1, Math.ceil(cleanValues.length * 0.95) - 1)];
};
const verdictCounts = (rows) => ({
  PASS: count(rows, (row) => row.walkcheckVerdict === 'PASS'),
  WARN: count(rows, (row) => row.walkcheckVerdict === 'WARN'),
  REJECT: count(rows, (row) => row.walkcheckVerdict === 'REJECT'),
  // `executionStatus: ERROR` means the real CLI stopped at L0 (bad file or
  // resource limit), not a crash. Keep it separate from CRASH/TIMEOUT.
  L0Stops: count(rows, (row) => row.executionStatus === 'ERROR'),
  CrashTimeout: count(rows, (row) => row.executionStatus === 'CRASH' || row.executionStatus === 'TIMEOUT'),
});
const profileRows = (rows, profile) => rows.filter((row) => row.profile === profile);
const ruleEntries = (rows, severity) => {
  const counts = new Map();
  for (const row of rows) {
    const source = severity === 'ERROR' ? row.errorRuleCounts : row.warnRuleCounts;
    for (const [rule, value] of Object.entries(source ?? {})) counts.set(rule, (counts.get(rule) ?? 0) + Number(value));
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};

const excludedKeys = new Set([
  ...(classification.excludeFromStats ?? []).map((entry) => entry.key),
  ...Object.entries(classification.files ?? {})
    .filter(([, entry]) => entry.excludeFromStats === true)
    .map(([key]) => key),
]);
const withoutDuplicates = (rows) => rows.filter((row) => !excludedKeys.has(`${row.group}/${row.fileName}`));
const fairRows = withoutDuplicates(unique(fair.results ?? []));
const strictRows = strict ? withoutDuplicates(unique(strict.results ?? [])) : [];
const duplicateInfo = classification.excludeFromStats?.[0];
const fairSummary = verdictCounts(fairRows);
const strictSummary = verdictCounts(strictRows);
const controlRows = controls?.results ?? [];
const controlSummary = verdictCounts(controlRows);
const validatorPass = count(fairRows, (row) => row.l0GlTFValidatorPassed);
const validatorCleanRejects = fairRows.filter((row) => row.l0GlTFValidatorPassed && row.walkcheckVerdict === 'REJECT').length;
const fairConclusive = fairRows.filter((row) => row.walkcheckVerdict === 'PASS' || row.walkcheckVerdict === 'WARN');
const fairGroups = ['Group_A', 'Group_B'].map((group) => {
  const rows = fairRows.filter((row) => row.group === group);
  return { group, rows, ...verdictCounts(rows) };
});
const fairClasses = ['game-prop', 'playable-interior', 'playable-level'].map((profile) => {
  const rows = profileRows(fairRows, profile);
  return { profile, rows, ...verdictCounts(rows) };
});

const lines = [];
const add = (...items) => lines.push(...items);

add('# Walkcheck benchmark report');
add('');
add(`Generated: ${new Date().toISOString()}`);
add('');
add('- Repository: https://github.com/UTHEEDDIE/walkcheck');
add(`- Git commit: \`${fair.tool?.gitCommit ?? 'unknown'}\``);
add(`- Node: \`${fair.tool?.node ?? 'unknown'}\`; CPU: ${fair.tool?.cpu ?? 'unknown'}; RAM: ${fmt(fair.tool?.totalMemoryMB, 0)} MB`);
add(`- Fair run: \`${fair.generatedAt}\``);
add(`- Strict run: ${strict ? `\`${strict.generatedAt}\`; profile \`${strict.profile}\`` : 'not available at report build time'}`);
add(`- Clean controls: ${controls ? `\`${controls.generatedAt}\`; ${controlRows.length} Khronos PBR assets` : 'not available at report build time'}`);
add(`- Unique Group A/B files: **${fairRows.length}**; duplicate excluded: ${duplicateInfo ? `\`${duplicateInfo.key}\` (${duplicateInfo.reason})` : 'none'}`);
add('');
add('## 1. Summary');
add('');
add('This report compares scene checks under two profile setups:');
add('');
add('1. **Fair-class run.** Each file uses the `game-prop`, `playable-interior` or `playable-level` profile assigned in `scripts/benchmark_profiles.json`. General profiles have `requiredNodePrefixes: []`, so they do not require Smogport gameplay tags.');
add('2. **Smogport run.** The same files use `smogport-slot-50x50`, an example-game profile that requires `SPAWN_`, a reachable `ZONE_`, 50 x 30 x 50 m bounds and a 12 m2 walkable floor. This measures fit with one project-specific slot. It is not a general quality score.');
add('');
add(`The independent Khronos glTF Validator passes ${validatorPass}/${fairRows.length} files (${pct(validatorPass, fairRows.length)}%). Walkcheck returns PASS or WARN for ${fairConclusive.length}/${fairRows.length} (${pct(fairConclusive.length, fairRows.length)}%) and REJECT for ${fairSummary.REJECT}/${fairRows.length} (${pct(fairSummary.REJECT, fairRows.length)}%).`);
add('');
add(`${fairSummary.L0Stops}/${fairRows.length} files stop at L0 because of invalid files or resource limits. ${fairSummary.CrashTimeout} checks crashed or timed out. The PASS/WARN/REJECT totals include L0 rejects.`);
add('');
add(`${validatorCleanRejects} rejected files pass the independent Khronos validator but fail checks for their assigned asset profile. These checks cover budgets, dimensions, ground contact, floor geometry and walkability.`);
add('');
add('The assignment file and raw reports are published so readers can inspect the profile choices and reproduce the results.');
add('');
if (controlRows.length > 0) {
  add('### Clean PBR controls');
  add('');
  add(`A separate current-commit run checks ${controlRows.length} licensed Khronos glTF Sample Assets under \`benchmark_controls/reference-profile.json\`, a benchmark-only L0-L2 profile that disables pivot/ground alignment for reference scans. All control findings stay in the control report; they are not mixed into the A/B percentages above.`);
  add('');
  add('| Controls | Validator pass | PASS | WARN | REJECT | L0 stops | Crash/timeout | Median ms |');
  add('|---|---:|---:|---:|---:|---:|---:|---:|');
  add(`| ${controlRows.length} | ${count(controlRows, (row) => row.l0GlTFValidatorPassed)} | ${controlSummary.PASS} | ${controlSummary.WARN} | ${controlSummary.REJECT} | ${controlSummary.L0Stops} | ${controlSummary.CrashTimeout} | ${fmt(median(controlRows.map((row) => row.durationMs)), 0)} |`);
  add('');
  for (const row of controlRows) {
    add(`- \`${esc(row.fileName)}\`: **${row.walkcheckVerdict}**, ${fmt(row.triangles, 0)} triangles, ${fmt(row.durationMs, 0)} ms${row.topWarnRules ? `; warnings: ${esc(row.topWarnRules)}` : ''}`);
  }
  add('');
}
add('## 2. Method');
add('');
add('- Each file is checked in a fresh `node dist/cli.js check` process. A process failure does not stop checks for later files.');
add('- The independent `gltf-validator` runs in a separate process and is stored next to the Walkcheck report.');
add('- Profiles are assigned by intended asset class, not by the dimensions of an export. A building with a normalized 1 m scale stays classified as a building, and its scale remains a finding.');
add('- All general profiles use `requiredNodePrefixes: []`. `SPAWN_`/`ZONE_` are required only by the two `scope: example-game` Smogport profiles.');
if (duplicateInfo) {
  add(`- \`${duplicateInfo.key}\` is a duplicate of \`${duplicateInfo.duplicateOf ?? 'another file'}\`; it is excluded from statistics, leaving ${fairRows.length} unique Group A/B files.`);
} else {
  add(`- The byte-identical \`sample (1).glb\` duplicate was deleted from the input set; ${fairRows.length} unique Group A/B files remain.`);
}
add('- Source scenes are read only. The runner never modifies an input.');
add('- The source models are not redistributed. The assigned profiles and the per-file raw reports are published so the analysis can be reproduced with the same inputs.');
add('');
add('### Fair-class assignment');
add('');
add('| Profile | Files | Policy |');
add('|---|---:|---|');
for (const [id, policy] of Object.entries(classification.profilePolicy ?? {})) {
  add(`| \`${id}\` | ${fairRows.filter((row) => row.profile === id).length} | ${esc(policy)} |`);
}
add('');
add('## 3. Fair-class results');
add('');
add('### Verdicts by assigned profile');
add('');
add('| Profile | Files | Validator pass | PASS | WARN | REJECT | L0 stops | Crash/timeout | Median ms | p95 ms |');
add('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for (const entry of fairClasses) {
  const validator = count(entry.rows, (row) => row.l0GlTFValidatorPassed);
  add(`| \`${entry.profile}\` | ${entry.rows.length} | ${validator} (${pct(validator, entry.rows.length)}%) | ${entry.PASS} | ${entry.WARN} | ${entry.REJECT} | ${entry.L0Stops} | ${entry.CrashTimeout} | ${fmt(median(entry.rows.map((row) => row.durationMs)), 0)} | ${fmt(p95(entry.rows.map((row) => row.durationMs)), 0)} |`);
}
add(`| **All** | **${fairRows.length}** | **${validatorPass} (${pct(validatorPass, fairRows.length)}%)** | **${fairSummary.PASS}** | **${fairSummary.WARN}** | **${fairSummary.REJECT}** | **${fairSummary.L0Stops}** | **${fairSummary.CrashTimeout}** | **${fmt(median(fairRows.map((row) => row.durationMs)), 0)}** | **${fmt(p95(fairRows.map((row) => row.durationMs)), 0)}** |`);
add('');
add('### Group A vs Group B');
add('');
add('| Group | Files | Validator pass | PASS | WARN | REJECT |');
add('|---|---:|---:|---:|---:|---:|');
for (const entry of fairGroups) {
  const validator = count(entry.rows, (row) => row.l0GlTFValidatorPassed);
  add(`| ${entry.group === 'Group_A' ? 'A - structured' : 'B - mixed asset folder'} | ${entry.rows.length} | ${validator} (${pct(validator, entry.rows.length)}%) | ${entry.PASS} | ${entry.WARN} | ${entry.REJECT} |`);
}
add('');
add('### Top fair-class rules');
add('');
add('| Severity | Rule | Findings |');
add('|---|---|---:|');
for (const [rule, value] of ruleEntries(fairRows, 'ERROR').slice(0, 12)) add(`| ERROR | \`${rule}\` | ${value} |`);
for (const [rule, value] of ruleEntries(fairRows, 'WARN').slice(0, 12)) add(`| WARN | \`${rule}\` | ${value} |`);
add('');
add('Rule counts are finding instances, not files. One file can emit the same rule more than once.');
add('');
add('### Files with PASS or WARN');
add('');
add('| File | Profile | Verdict | Exit | Triangles | VRAM MiB | Key remaining findings |');
add('|---|---|---|---:|---:|---:|---|');
for (const row of fairConclusive.sort((a, b) => a.fileName.localeCompare(b.fileName))) {
  add(`| ${esc(row.fileName)} | \`${row.profile}\` | **${row.walkcheckVerdict}** | ${row.exitCode} | ${fmt(row.triangles, 0)} | ${fmt(row.estimatedVramMB, 2)} | ${esc(row.topWarnRules || row.topErrorRules || 'none')} |`);
}
add('');
add('## 4. Smogport profile results');
add('');
if (!strict) {
  add('Strict run is not present yet. Run the benchmark again without `--classification` under `smogport-slot-50x50`.');
} else {
  add('The same unique files, without per-file assignment, checked against `smogport-slot-50x50`. This is an example-game contract: `SPAWN_` >= 1, reachable `ZONE_` >= 1, 50 x 30 x 50 m bounds and `minWalkableAreaM2: 12`.');
  add('');
  add('| Verdict | Files | Share |');
  add('|---|---:|---:|');
  add(`| PASS | ${strictSummary.PASS} | ${pct(strictSummary.PASS, strictRows.length)}% |`);
  add(`| WARN | ${strictSummary.WARN} | ${pct(strictSummary.WARN, strictRows.length)}% |`);
  add(`| REJECT | ${strictSummary.REJECT} | ${pct(strictSummary.REJECT, strictRows.length)}% |`);
  add(`| L0 stops | ${strictSummary.L0Stops} | ${pct(strictSummary.L0Stops, strictRows.length)}% |`);
  add(`| Crash/timeout | ${strictSummary.CrashTimeout} | ${pct(strictSummary.CrashTimeout, strictRows.length)}% |`);
  add('');
  add(`Files that pass the project profile: ${strictSummary.PASS}/${strictRows.length}. The profile covers one game and one 50 x 50 m slot. Use the fair-class results to compare general asset checks.`);
  add('');
  add('| Strict rule | Findings |');
  add('|---|---:|');
  for (const [rule, value] of ruleEntries(strictRows, 'ERROR').slice(0, 12)) add(`| \`${rule}\` | ${value} |`);
  add('');
  add('Rule counts are finding instances, not files.');
}
add('');
add('## 5. Rule checks in this run');
add('');
add('- `L1_UV_OUT_OF_RANGE` is REPEAT-aware: tiled UVs above 1.0 on REPEAT samplers are not findings.');
add('- `L1_DOUBLE_SIDED_HEAVY` measures world-space double-sided area in m2, not local triangle count.');
add('- `L1_ORPHAN_RESOURCE` returns indexed mesh/material/texture targets and `remediation.action: "prune_resources"`.');
add('- `L4_REQUIRED_NODES_MISSING` has no random nearest-mesh target; `position` is absent and the suggested coordinate is in `remediation.suggestedPosition`.');
add('- `L2_BOUNDS_X/Y/Z` list up to three largest contributing mesh nodes.');
add('- General profiles do not require `SPAWN_`/`ZONE_`; `playable-interior` checks a plain room through L0-L4.');
add('- Degenerate triangles, UV range and double-sided area share one pass over decoded position/UV arrays.');
add('');
add('## 6. Performance');
add('');
const slowest = [...fairRows].sort((a, b) => b.durationMs - a.durationMs).slice(0, 5);
add('Longest fair-class checks:');
add('');
add('| File | Profile | Duration ms | Triangles | Size MB |');
add('|---|---|---:|---:|---:|');
for (const row of slowest) add(`| ${esc(row.fileName)} | \`${row.profile}\` | ${fmt(row.durationMs, 0)} | ${fmt(row.triangles, 0)} | ${fmt(row.fileSizeMB, 1)} |`);
add('');
add('## 7. Reproduce the results');
add('');
add('```bash');
add('npm install');
add('npm run build');
add('# Source models are not redistributed. Place them under:');
add('#   input_files/structured_models/*.glb');
add('#   input_files/ai_slop/*.glb');
add('npx tsx scripts/run-benchmark.ts --classification scripts/benchmark_profiles.json --out benchmark_results');
add('npx tsx scripts/run-benchmark.ts --profile smogport-slot-50x50 --out benchmark_results_strict');
add('node scripts/build-fair-report.mjs');
add('```');
add('');
add('Raw evidence: `benchmark_raw.json`, `benchmark_results_strict/benchmark_raw.json`, per-file `agent/report.json` and `validator.stdout.json` under `_runs/`.');
add('');

await writeFile(REPORT_PATH, `${lines.join('\n')}`, 'utf8');

const csvHeader = [
  'group', 'file', 'profile', 'executionStatus', 'verdict', 'exitCode', 'durationMs',
  'triangles', 'drawCalls', 'estimatedVramMB', 'maxTextureSize', 'validatorPassed',
  'topErrorRules', 'topWarnRules',
];
const csvCell = (value) => {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
const csvRows = fairRows.map((row) => [
  row.group, row.fileName, row.profile, row.executionStatus, row.walkcheckVerdict,
  row.exitCode, row.durationMs, row.triangles, row.drawCalls, row.estimatedVramMB,
  row.maxTextureSize, row.l0GlTFValidatorPassed, row.topErrorRules, row.topWarnRules,
].map(csvCell).join(','));
await writeFile(CSV_PATH, `${[csvHeader.join(','), ...csvRows].join('\n')}\n`, 'utf8');

console.log(`Wrote ${REPORT_PATH}`);
console.log(`Wrote ${CSV_PATH}`);
console.log(JSON.stringify({
  fair: { files: fairRows.length, ...fairSummary, validatorPass },
  strict: strict ? { files: strictRows.length, ...strictSummary } : null,
}, null, 2));
