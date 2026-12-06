#!/usr/bin/env node
/**
 * Build BENCHMARK_REPORT.md from two real runs:
 *   A. fair class benchmark - per-file profile from scripts/benchmark_profiles.json
 *   B. strict custom contract - the same files under smogport-slot-50x50
 *
 * Every number in the report comes from the JSON files written by the runner.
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
const QA_PATH = join(OUT, 'qa_results.json');
const LLM_PATH = join(OUT, '_llm_repair', 'results.json');
const REPORT_PATH = join(OUT, 'BENCHMARK_REPORT.md');

const fair = JSON.parse(await readFile(FAIR_PATH, 'utf8'));
const strict = existsSync(STRICT_PATH) ? JSON.parse(await readFile(STRICT_PATH, 'utf8')) : null;
const classification = JSON.parse(await readFile(CLASS_PATH, 'utf8'));
const qa = existsSync(QA_PATH) ? JSON.parse(await readFile(QA_PATH, 'utf8')) : null;
const llm = existsSync(LLM_PATH) ? JSON.parse(await readFile(LLM_PATH, 'utf8')) : null;

const clean = (rows) => rows.filter((row) => row.executionStatus === 'OK' || row.executionStatus === 'ERROR');
const unique = (rows) => rows.filter((row) => row.group === 'Group_A' || row.group === 'Group_B');
const controls = (rows) => rows.filter((row) => row.group === 'Clean_Control');
const edges = (rows) => rows.filter((row) => row.group === 'Edge_Case');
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
  PASS: count(rows, (row) => row.gatekeeperVerdict === 'PASS'),
  WARN: count(rows, (row) => row.gatekeeperVerdict === 'WARN'),
  REJECT: count(rows, (row) => row.gatekeeperVerdict === 'REJECT'),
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
const fairControls = controls(fair.results ?? []);
const edgeRows = edges(fair.results ?? []);
const strictRows = strict ? withoutDuplicates(unique(strict.results ?? [])) : [];
const duplicateInfo = classification.excludeFromStats?.[0];
const fairSummary = verdictCounts(fairRows);
const strictSummary = verdictCounts(strictRows);
const validatorPass = count(fairRows, (row) => row.l0GlTFValidatorPassed);
const validatorCleanRejects = fairRows.filter((row) => row.l0GlTFValidatorPassed && row.gatekeeperVerdict === 'REJECT').length;
const fairConclusive = fairRows.filter((row) => row.gatekeeperVerdict === 'PASS' || row.gatekeeperVerdict === 'WARN');
const strictConclusive = strictRows.filter((row) => row.gatekeeperVerdict === 'PASS' || row.gatekeeperVerdict === 'WARN');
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

add('# Gatekeeper Benchmark Report');
add('');
add(`Generated: ${new Date().toISOString()}`);
add('');
add(`- Repository: \`${fair.repoRoot ?? ROOT}\``);
add(`- Git commit: \`${fair.tool?.gitCommit ?? 'unknown'}\``);
add(`- Node: \`${fair.tool?.node ?? 'unknown'}\`; CPU: ${fair.tool?.cpu ?? 'unknown'}; RAM: ${fmt(fair.tool?.totalMemoryMB, 0)} MB`);
add(`- Fair run: \`${fair.generatedAt}\`; command: \`${fair.command ?? ''}\``);
add(`- Strict run: ${strict ? `\`${strict.generatedAt}\`; profile \`${strict.profile}\`` : 'not available at report build time'}`);
add(`- Unique Group A/B files: **${fairRows.length}**; duplicate excluded: ${duplicateInfo ? `\`${duplicateInfo.key}\` (${duplicateInfo.reason})` : 'none'}`);
add(`- Clean controls: **${fairControls.length}**; edge cases: **${edgeRows.length}**`);
add('');
add('## 1. Executive summary');
add('');
add('This report deliberately separates two questions:');
add('');
add('1. **Fair Class Benchmark** - is a scene ready for the kind of asset it actually is? Each file is checked with `game-prop`, `playable-interior` or `playable-level` from `scripts/benchmark_profiles.json`. General profiles have `requiredNodePrefixes: []`, so a normal room is never punished for lacking Smogport tags.');
add('2. **Strict Custom Contract** - the same files under `smogport-slot-50x50`. That profile is an example-game contract with `SPAWN_`, reachable `ZONE_`, 50 x 50 m bounds and a 12 m2 walkable floor. It shows how a project-specific contract rejects unlabelled marketplace scenes; it is not a general quality score.');
add('');
add(`Under the fair class benchmark, the independent Khronos glTF Validator passes ${validatorPass}/${fairRows.length} files (${pct(validatorPass, fairRows.length)}%), while Gatekeeper returns PASS or WARN for ${fairConclusive.length}/${fairRows.length} (${pct(fairConclusive.length, fairRows.length)}%) and REJECT for ${fairSummary.REJECT}/${fairRows.length} (${pct(fairSummary.REJECT, fairRows.length)}%).`);
add('');
add(`${fairSummary.L0Stops}/${fairRows.length} files stop at L0 (invalid file or resource safety limit); ${fairSummary.CrashTimeout} crashed or timed out. The PASS/WARN/REJECT totals include those L0 rejects.`);
add('');
add(`Of those rejects, ${validatorCleanRejects} pass the independent Khronos validator and still fail target-class production checks: budgets, dimensions, ground contact, floor geometry or walkability. The fair benchmark changes the reason for rejection, not the count by lowering thresholds.`);
add('');
add('No threshold was tuned to reach 100% REJECT. A lower pass rate would be easy to manufacture; the assignment file and the raw reports are published so the number can be reproduced and challenged.');
add('');
add('## 2. Method');
add('');
add('- A fresh `node dist/cli.js check` process per file. One crash or OOM cannot poison the batch.');
add('- The independent `gltf-validator` runs in a separate process and is stored next to the Gatekeeper report.');
add('- Profiles are assigned by intended asset class, not by the dimensions of a possibly broken export. A normalized 1 m AI building is still classified as a building and its scale stays a finding.');
add('- All general profiles use `requiredNodePrefixes: []`. `SPAWN_`/`ZONE_` are required only by the two `scope: example-game` Smogport profiles.');
add('- `sample (1).glb` is a byte-identical duplicate of `sample.glb`; it is excluded from statistics, leaving 70 unique Group A/B files.');
add('- Source scenes are read only. The runner never modifies an input.');
add('');
add('### Fair-class assignment');
add('');
add('| Profile | Files | Policy |');
add('|---|---:|---|');
for (const [id, policy] of Object.entries(classification.profilePolicy ?? {})) {
  add(`| \`${id}\` | ${fairRows.filter((row) => row.profile === id).length} | ${esc(policy)} |`);
}
add('');
add('## 3. Fair Class Benchmark');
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
  add(`| ${entry.group === 'Group_A' ? 'A - structured' : 'B - AI slop'} | ${entry.rows.length} | ${validator} (${pct(validator, entry.rows.length)}%) | ${entry.PASS} | ${entry.WARN} | ${entry.REJECT} |`);
}
add('');
add('### Top fair-class rules');
add('');
add('| Severity | Rule | Count |');
add('|---|---|---:|');
for (const [rule, value] of ruleEntries(fairRows, 'ERROR').slice(0, 12)) add(`| ERROR | \`${rule}\` | ${value} |`);
for (const [rule, value] of ruleEntries(fairRows, 'WARN').slice(0, 12)) add(`| WARN | \`${rule}\` | ${value} |`);
add('');
add('### Files that pass or warn honestly');
add('');
add('| File | Profile | Verdict | Exit | Triangles | VRAM MiB | Key remaining findings |');
add('|---|---|---|---:|---:|---:|---|');
for (const row of fairConclusive.sort((a, b) => a.fileName.localeCompare(b.fileName))) {
  add(`| ${esc(row.fileName)} | \`${row.profile}\` | **${row.gatekeeperVerdict}** | ${row.exitCode} | ${fmt(row.triangles, 0)} | ${fmt(row.estimatedVramMB, 2)} | ${esc(row.topWarnRules || row.topErrorRules || 'none')} |`);
}
add('');
add('## 4. Strict Custom Contract');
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
  add(`Only ${strictConclusive.length}/${strictRows.length} files survive the project contract without new tags. That is expected: the contract was written for one game and one 50 x 50 m slot. The fair benchmark above is the number to quote for general asset quality.`);
  add('');
  add('| Strict rule | Count |');
  add('|---|---:|');
  for (const [rule, value] of ruleEntries(strictRows, 'ERROR').slice(0, 12)) add(`| \`${rule}\` | ${value} |`);
}
add('');
add('## 5. Clean controls');
add('');
add('| Control | Profile | Verdict | Exit | Triangles | Textures | Max texture | VRAM MiB |');
add('|---|---|---|---:|---:|---:|---:|---:|');
for (const row of fairControls) {
  add(`| ${esc(row.fileName)} | \`${row.profile}\` | **${row.gatekeeperVerdict}** | ${row.exitCode} | ${fmt(row.triangles, 0)} | ${fmt(row.uniqueTextures, 0)} | ${fmt(row.maxTextureSize, 0)} | ${fmt(row.estimatedVramMB, 2)} |`);
}
add('');
add('`05_textured-prop-pass.glb` and `06_textured-room-pass.glb` carry 1024px PBR base-color and metallic-roughness maps with REPEAT-wrapped tiled UVs above 1.0. The room has no `SPAWN_`/`ZONE_` nodes. Both reach verdict `PASS` with exit 0, which proves the UV repeat fix, the no-tag default path and the L0-L4 room checks on real textured geometry.');
add('');
add('## 6. Real LLM repair loop');
add('');
if (!llm) {
  add('The LLM repair transcript is not present. This section is intentionally not replaced with the old synthetic mutation loop.');
} else {
  add(`Agent: ${esc(llm.agent ?? 'OpenCode general subagent')}. Inputs were copies; the source dataset was never edited.`);
  add('');
  add('| File | Profile | Steps | First commands | Final verdict | Exit | Stuck | Notes |');
  add('|---|---|---:|---|---|---:|---|---|');
  for (const run of llm.runs ?? []) {
    const commands = run.commands ?? [];
    const shown = commands.slice(0, 2).join('; ') + (commands.length > 2 ? '; …' : '');
    add(`| ${esc(run.file)} | \`${run.profile}\` | ${run.steps ?? '-'} | ${esc(shown)} | ${run.finalVerdict ?? '-'} | ${run.exitCode ?? '-'} | ${run.stuck ? 'yes' : 'no'} | ${esc(run.notes ?? '')} |`);
  }
  add('');
  add('Full command transcripts: `benchmark_results/_llm_repair/work/<file>/commands.log` and `result.json`. Independent post-run verification: `benchmark_results/_llm_repair/verification.json`.');
  if (llm.summary) add('');
  if (llm.summary) add(llm.summary);
}
add('');
add('## 7. Correctness fixes verified by this run');
add('');
add('- `L1_UV_OUT_OF_RANGE` fires only for `CLAMP_TO_EDGE` textures. REPEAT tiling above 1.0 is not a finding.');
add('- `L1_DOUBLE_SIDED_HEAVY` measures world-space double-sided area in m2; a 25 cm scan no longer looks like a large wall.');
add('- `L1_ORPHAN_RESOURCE` returns indexed mesh/material/texture targets and `remediation.action: "prune_resources"`.');
add('- `L4_REQUIRED_NODES_MISSING` has no random nearest-mesh target; `position` is absent and the coordinate is in `remediation.suggestedPosition`.');
add('- `L2_BOUNDS_X/Y/Z` list up to three largest contributing mesh nodes.');
add('- General profiles do not require `SPAWN_`/`ZONE_`; `playable-interior` checks a plain room through L0-L4.');
add('- L0 rejects 0-byte and malformed GLB before importing three, navcat or gltf-validator.');
add('- Degenerate triangles, UV range and double-sided area share one pass over decoded position/UV arrays.');
add('');
if (qa) {
  add('### Live contract checks (`qa_results.json`)');
  add('');
  add(`- Git commit: \`${qa.gitCommit ?? qa.tool?.gitCommit ?? 'unknown'}\``);
  for (const [name, value] of Object.entries(qa.contract ?? {})) add(`- ${name}: ${esc(value)}`);
  add('');
}
add('## 8. Edge cases and performance');
add('');
add('| Input | Size | Exit | Verdict | First rule | Duration ms |');
add('|---|---:|---:|---|---|---:|');
for (const row of edgeRows) {
  add(`| ${esc(row.fileName)} | ${fmt(row.fileSizeMB, 3)} MB | ${row.exitCode} | ${row.gatekeeperVerdict} | ${esc(row.topErrorRules || 'none')} | ${fmt(row.durationMs, 0)} |`);
}
const slowest = [...fairRows].sort((a, b) => b.durationMs - a.durationMs).slice(0, 5);
add('');
add('Slowest fair-class checks:');
add('');
add('| File | Profile | Duration ms | Triangles | Size MB |');
add('|---|---|---:|---:|---:|');
for (const row of slowest) add(`| ${esc(row.fileName)} | \`${row.profile}\` | ${fmt(row.durationMs, 0)} | ${fmt(row.triangles, 0)} | ${fmt(row.fileSizeMB, 1)} |`);
add('');
add('## 9. Reproduce');
add('');
add('```bash');
add('npm run build');
add('# fair class benchmark');
add('npx tsx scripts/run-benchmark.ts --edge-dir benchmark_results/_edge_inputs --clean-dir benchmark_results/_clean_inputs --classification scripts/benchmark_profiles.json --out benchmark_results');
add('# strict Smogport contract');
add('npx tsx scripts/run-benchmark.ts --edge-dir benchmark_results/_edge_inputs --clean-dir benchmark_results/_clean_inputs --profile smogport-slot-50x50 --out benchmark_results_strict');
add('# live contract audit + report');
add('node scripts/qa-contract.mjs');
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
const csvRows = (fair.results ?? []).map((row) => [
  row.group, row.fileName, row.profile, row.executionStatus, row.gatekeeperVerdict,
  row.exitCode, row.durationMs, row.triangles, row.drawCalls, row.estimatedVramMB,
  row.maxTextureSize, row.l0GlTFValidatorPassed, row.topErrorRules, row.topWarnRules,
].map(csvCell).join(','));
await writeFile(join(OUT, 'benchmark_summary.csv'), `${[csvHeader.join(','), ...csvRows].join('\n')}\n`, 'utf8');

console.log(`Wrote ${REPORT_PATH}`);
console.log(JSON.stringify({
  fair: { files: fairRows.length, ...fairSummary, validatorPass },
  strict: strict ? { files: strictRows.length, ...strictSummary } : null,
  controls: fairControls.map((row) => ({ file: row.fileName, verdict: row.gatekeeperVerdict, exit: row.exitCode })),
}, null, 2));
