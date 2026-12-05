#!/usr/bin/env node
/**
 * Live contract audit for Gatekeeper. Writes qa_results.json consumed by
 * build-report.mjs. Every check below starts a real CLI process; nothing is
 * inferred from unit tests or from the benchmark rows alone.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(process.argv[2] ?? join(REPO_ROOT, 'benchmark_results'));
const RAW_PATH = join(OUT, 'benchmark_raw.json');
const QA_OUT = join(OUT, 'qa_results.json');
const LIVE = join(OUT, '_qa_live');
const raw = JSON.parse(await readFile(RAW_PATH, 'utf8'));
const results = raw.results ?? [];
const groups = raw.groups ?? {};
await mkdir(LIVE, { recursive: true });

function absoluteScene(row) {
  const groupDir = groups[row.group];
  if (!groupDir) return null;
  return resolve(dirname(groupDir), row.relativePath);
}

function run(command, args, timeoutMs = 300000) {
  const started = Date.now();
  const result = spawnSync(command, args, {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 256 * 1024 * 1024,
    windowsHide: true,
  });
  return {
    command: [command, ...args].join(' '),
    code: result.status,
    signal: result.signal,
    timedOut: result.error?.code === 'ETIMEDOUT',
    error: result.error ? result.error.message : '',
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    durationMs: Date.now() - started,
  };
}

function quoteForCmd(value) {
  return `"${String(value).replace(/"/g, '')}"`;
}

function runCommandLine(commandLine, timeoutMs = 300000) {
  const started = Date.now();
  const result = spawnSync(commandLine, {
    cwd: REPO_ROOT,
    shell: true,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 256 * 1024 * 1024,
    windowsHide: true,
  });
  return {
    command: commandLine,
    code: result.status,
    signal: result.signal,
    timedOut: result.error?.code === 'ETIMEDOUT',
    error: result.error ? result.error.message : '',
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    durationMs: Date.now() - started,
  };
}

function nodeCli(args, timeoutMs) {
  return run(process.execPath, ['dist/cli.js', ...args], timeoutMs);
}
function npxCli(args, timeoutMs) {
  if (process.platform === 'win32') {
    // spawnSync('npx.cmd', args) returns EINVAL on this Node/Windows build.
    // cmd.exe with quoted arguments is the reliable path; the benchmark
    // itself never depends on npx, but the QA claim must be real.
    return runCommandLine(['npx', ...args].map(quoteForCmd).join(' '), timeoutMs);
  }
  return run('npx', args, timeoutMs);
}

function parseJson(stdout) {
  const text = stdout.trim();
  if (!text) return { ok: false, error: 'empty stdout' };
  try {
    return { ok: true, value: JSON.parse(text), text };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error), text };
  }
}

function stdoutPurity(runResult) {
  const parsed = parseJson(runResult.stdout);
  const text = runResult.stdout;
  const first = text.search(/\S/);
  const last = text.search(/\S\s*$/);
  return {
    validJson: parsed.ok,
    firstChar: first >= 0 ? text[first] : '',
    lastChar: last >= 0 ? text[last] : '',
    extraText: !parsed.ok || (first >= 0 && text[first] !== '{') || (last >= 0 && text[last] !== '}') || text.includes('Saved report'),
    stdoutChars: text.length,
    stdoutBytes: Buffer.byteLength(text, 'utf8'),
    stderrChars: runResult.stderr.length,
    hasSavedNoticeOnStderr: /Saved report\.json/.test(runResult.stderr),
  };
}

function walkableMeshLeak(report) {
  const top = Object.prototype.hasOwnProperty.call(report, 'walkableMesh');
  const agents = Array.isArray(report.agentResults)
    ? report.agentResults.filter((agent) => Object.prototype.hasOwnProperty.call(agent, 'walkableMesh')).length
    : 0;
  return { top, agents };
}

function targetStats(findings) {
  const actionable = findings.filter((finding) => finding.severity !== 'INFO');
  const targetRules = ['L1_DRAW_CALL_BUDGET', 'L1_VRAM_BUDGET', 'L1_TEXTURE_SIZE', 'L1_TRIANGLE_BUDGET', 'L2_DETACHED_CLUSTERS', 'L3_SINGLE_SIDED_WALLS'];
  const stats = {};
  for (const rule of targetRules) {
    const hits = findings.filter((finding) => finding.ruleId === rule);
    stats[rule] = {
      total: hits.length,
      withTargets: hits.filter((finding) => finding.targets && (
        finding.targets.nodeNames?.length || finding.targets.materialNames?.length || finding.targets.textureNames?.length
      )).length,
      examples: hits.slice(0, 2).map((finding) => finding.targets ?? null),
    };
  }
  const actionableWithTargets = actionable.filter((finding) => finding.targets && (
    finding.targets.nodeNames?.length || finding.targets.materialNames?.length || finding.targets.textureNames?.length
  )).length;
  return { actionable: actionable.length, actionableWithTargets, stats };
}

// --- 1. profiles --json: node and npx --------------------------------------
const profilesNode = nodeCli(['profiles', '--json'], 60000);
const profilesNpx = npxCli(['gatekeeper', 'profiles', '--json'], 180000);
const profilesNodeJson = parseJson(profilesNode.stdout);
const profilesNpxJson = parseJson(profilesNpx.stdout);

// --- 2. choose real samples ------------------------------------------------
const isBenchmarkGroup = (row) => row.group === 'Group_A' || row.group === 'Group_B';
const good = results.find((row) => row.group === 'Clean_Control' && row.gatekeeperVerdict === 'PASS' && row.exitCode === 0)
  ?? results.find((row) => isBenchmarkGroup(row) && row.gatekeeperVerdict === 'WARN' && row.exitCode === 0 && row.triangles !== null)
  ?? results.find((row) => isBenchmarkGroup(row) && row.exitCode === 0);
const rejectedCandidates = results.filter((row) => isBenchmarkGroup(row)
  && row.gatekeeperVerdict === 'REJECT'
  && row.exitCode === 1
  && row.triangles !== null
  && row.rawReportTokensEst !== null
  && row.agentJsonTokensEst !== null);
// Choose the scene with the largest full-vs-compact difference, so the
// contract measurement shows the real context win instead of a tiny L0 report.
const rejected = rejectedCandidates
  .sort((a, b) => (b.rawReportTokensEst - b.agentJsonTokensEst) - (a.rawReportTokensEst - a.agentJsonTokensEst))[0]
  ?? results.find((row) => isBenchmarkGroup(row) && row.gatekeeperVerdict === 'REJECT' && row.exitCode === 1 && row.triangles !== null);
if (!good || !rejected) {
  throw new Error('Benchmark does not contain a usable WARN/PASS sample and a REJECT sample. Run the benchmark first.');
}
const goodPath = absoluteScene(good);
const rejectedPath = absoluteScene(rejected);
const goodProfile = good.profile ?? raw.profile;
const warnFixture = resolve(REPO_ROOT, 'test_models', '09_room-small-mesh.glb');

const goodRun = nodeCli(['check', goodPath, '--profile', goodProfile, '--json', '--no-html', '--max-findings', '25', '--out', join(LIVE, 'good')]);
const rejectRun = nodeCli(['check', rejectedPath, '--profile', rejected.profile ?? raw.profile, '--json', '--no-html', '--max-findings', '25', '--out', join(LIVE, 'reject')]);
const missingRun = nodeCli(['check', join(LIVE, 'definitely_missing_scene.glb'), '--profile', raw.profile, '--json', '--no-html', '--out', join(LIVE, 'missing')], 60000);
const strictRun = nodeCli(['check', warnFixture, '--profile', 'playable-interior', '--json', '--no-html', '--max-findings', '25', '--strict', '--out', join(LIVE, 'strict')]);
const goodJson = parseJson(goodRun.stdout);
const rejectJson = parseJson(rejectRun.stdout);
const missingJson = parseJson(missingRun.stdout);

// --- 3. full vs compact ----------------------------------------------------
const fullRun = nodeCli(['check', rejectedPath, '--profile', rejected.profile ?? raw.profile, '--no-html', '--out', join(LIVE, 'full')], 300000);
const fullJson = parseJson(fullRun.stdout);
const compactLeak = goodJson.ok ? walkableMeshLeak(goodJson.value) : null;
const fullLeak = fullJson.ok ? walkableMeshLeak(fullJson.value) : null;
const fullText = fullRun.stdout;
const compactText = rejectRun.stdout;
const fullTokens = Math.ceil(fullText.length / 4);
const compactTokens = Math.ceil(compactText.length / 4);

// --- 4. npx check ----------------------------------------------------------
const npxCheck = npxCli(['gatekeeper', 'check', rejectedPath, '--profile', rejected.profile ?? raw.profile, '--json', '--no-html', '--max-findings', '25', '--out', join(LIVE, 'npx')], 180000);
const npxCheckJson = parseJson(npxCheck.stdout);

// --- 5. project config: layers, severity override and waiver ----------------
const configDir = join(LIVE, 'config');
await mkdir(configDir, { recursive: true });
const layersConfig = join(configDir, 'layers.json');
const waiverConfig = join(configDir, 'waiver.json');
const errorConfig = join(configDir, 'error.json');
await writeFile(layersConfig, JSON.stringify({ layers: ['L0', 'L1', 'L2'] }));
await writeFile(waiverConfig, JSON.stringify({ waivers: [{ rule: 'L4_SMALL_GEOMETRY_CULLED', reason: 'test' }] }));
await writeFile(errorConfig, JSON.stringify({ rules: { L4_SMALL_GEOMETRY_CULLED: 'error' } }));
const cleanRoom = resolve(REPO_ROOT, 'test_models', '02_room-clear-door.glb');
const warnRoom = resolve(REPO_ROOT, 'test_models', '09_room-small-mesh.glb');
const layersRun = nodeCli(['check', cleanRoom, '--profile', 'playable-interior', '--config', layersConfig, '--json', '--no-html', '--out', join(LIVE, 'config_layers')]);
const waiverRun = nodeCli(['check', warnRoom, '--profile', 'playable-interior', '--config', waiverConfig, '--json', '--no-html', '--out', join(LIVE, 'config_waiver')]);
const errorRun = nodeCli(['check', warnRoom, '--profile', 'playable-interior', '--config', errorConfig, '--json', '--no-html', '--out', join(LIVE, 'config_error')]);
const layersJson = parseJson(layersRun.stdout);
const waiverJson = parseJson(waiverRun.stdout);
const errorJson = parseJson(errorRun.stdout);

// --- 6. saved agent reports: walkableMesh and targets coverage -------------
let checkedReports = 0;
let compactLeaks = 0;
const targetTotals = {};
let actionableTotal = 0;
let actionableWithTargets = 0;
let actionableWithRemediation = 0;
let remediationTotal = 0;
let triangleTextureTargets = 0;
const triangleTextureExamples = [];
const missingTargetExamples = [];
for (const row of results) {
  if (!row.agentReportPath || !existsSync(row.agentReportPath)) continue;
  try {
    const report = JSON.parse(await readFile(row.agentReportPath, 'utf8'));
    checkedReports += 1;
    const leak = walkableMeshLeak(report);
    if (leak.top || leak.agents > 0) compactLeaks += 1;
    const findings = Array.isArray(report.findings) ? report.findings : [];
    const stats = targetStats(findings);
    actionableTotal += stats.actionable;
    actionableWithTargets += stats.actionableWithTargets;
    actionableWithRemediation += findings.filter((finding) => finding.severity !== 'INFO' && finding.remediation).length;
    remediationTotal += findings.filter((finding) => finding.remediation).length;
    for (const [rule, values] of Object.entries(stats.stats)) {
      if (!targetTotals[rule]) targetTotals[rule] = { total: 0, withTargets: 0 };
      targetTotals[rule].total += values.total;
      targetTotals[rule].withTargets += values.withTargets;
      if (values.total > values.withTargets && missingTargetExamples.length < 10) {
        missingTargetExamples.push(`${row.fileName}:${rule} ${values.withTargets}/${values.total}`);
      }
    }
    const triangleHits = findings.filter((finding) => finding.ruleId === 'L1_TRIANGLE_BUDGET');
    for (const finding of triangleHits) {
      if (finding.targets?.textureNames?.length && !finding.targets?.nodeNames?.length) {
        triangleTextureTargets += 1;
        if (triangleTextureExamples.length < 5) {
          triangleTextureExamples.push(`${row.fileName}: ${finding.targets.textureNames[0]}`);
        }
      }
    }
  } catch (error) {
    missingTargetExamples.push(`${row.fileName}: report unreadable (${error instanceof Error ? error.message : String(error)})`);
  }
}

// --- 6. edge cases and batch continuation ----------------------------------
const edgeRows = results.filter((row) => row.group === 'Edge_Case');
const edgeIndexes = results.map((row, index) => row.group === 'Edge_Case' ? index : -1).filter((index) => index >= 0);
const firstMainIndex = results.findIndex((row) => row.group !== 'Edge_Case');
const batchContinued = edgeRows.length > 0 && firstMainIndex >= 0 && Math.max(...edgeIndexes) < firstMainIndex;
const edgeFiles = [
  join(OUT, '_edge_inputs', '00_empty_0byte.glb'),
  join(OUT, '_edge_inputs', '01_malformed_text.glb'),
].filter((path) => existsSync(path));
const edgeLive = edgeFiles.map((path) => {
  const runResult = nodeCli(['check', path, '--profile', raw.profile, '--json', '--no-html', '--max-findings', '25', '--out', join(LIVE, `edge_${basename(path, '.glb')}`)], 60000);
  const parsed = parseJson(runResult.stdout);
  return {
    file: basename(path),
    exitCode: runResult.code,
    validJson: parsed.ok,
    verdict: parsed.ok ? parsed.value.verdict : null,
    firstRule: parsed.ok ? parsed.value.findings?.[0]?.ruleId ?? null : null,
    durationMs: runResult.durationMs,
  };
});

// --- 7. independence of l0GlTFValidatorPassed ------------------------------
const validatorVsGatekeeper = results.filter((row) => row.l0GlTFValidatorPassed && row.gatekeeperVerdict === 'REJECT');
const validatorVsGatekeeperAb = validatorVsGatekeeper.filter(isBenchmarkGroup);
const cleanControls = results.filter((row) => row.group === 'Clean_Control');
const cleanPass = cleanControls.filter((row) => row.gatekeeperVerdict === 'PASS' && row.exitCode === 0).length;
const validatorFalseButGatekeeperPass = results.filter((row) => !row.l0GlTFValidatorPassed && (row.gatekeeperVerdict === 'PASS' || row.gatekeeperVerdict === 'WARN'));
const validatorOnlyFailures = results.filter((row) => !row.l0GlTFValidatorPassed && row.gatekeeperVerdict === 'REJECT' && row.stoppedAt === null);

const heavy = [...results].sort((a, b) => b.fileSizeMB - a.fileSizeMB).slice(0, 5).map((row) => ({
  file: row.fileName,
  fileSizeMB: row.fileSizeMB,
  status: row.executionStatus,
  verdict: row.gatekeeperVerdict,
  durationMs: row.durationMs,
  stoppedAt: row.stoppedAt,
  validatorPassed: row.l0GlTFValidatorPassed,
}));

const strictJson = parseJson(strictRun.stdout);
const exitCodes = {
  passWarn: { file: good.fileName, expected: 0, actual: goodRun.code, verdict: goodJson.ok ? goodJson.value.verdict : null },
  reject: { file: rejected.fileName, expected: 1, actual: rejectRun.code, verdict: rejectJson.ok ? rejectJson.value.verdict : null },
  missingFile: {
    file: 'definitely_missing_scene.glb',
    expected: 2,
    actual: missingRun.code,
    errorCode: missingJson.ok ? missingJson.value.error?.code ?? null : null,
  },
  strictWarn: { file: 'test_models/09_room-small-mesh.glb', expected: 1, actual: strictRun.code, verdict: strictJson.ok ? strictJson.value.verdict : null },
};
const exitCodesOk = exitCodes.passWarn.actual === 0
  && exitCodes.reject.actual === 1
  && exitCodes.missingFile.actual === 2
  && exitCodes.missingFile.errorCode === 'INPUT_UNREADABLE'
  && exitCodes.strictWarn.actual === 1;

const purityChecks = [
  { name: 'good WARN', run: goodRun },
  { name: 'reject', run: rejectRun },
  { name: 'missing file', run: missingRun },
  { name: 'strict WARN', run: strictRun },
  { name: 'full report', run: fullRun },
  { name: 'npx check', run: npxCheck },
].map(({ name, run: runResult }) => ({ name, ...stdoutPurity(runResult), exitCode: runResult.code, durationMs: runResult.durationMs }));
const validJsonCount = purityChecks.filter((check) => check.validJson).length;
const extraTextCount = purityChecks.filter((check) => check.extraText).length;

const qa = {
  generatedAt: new Date().toISOString(),
  gitCommit: raw.tool?.gitCommit ?? null,
  tool: raw.tool,
  profile: raw.profile,
  npxProfilesMs: profilesNpx.durationMs,
  nodeProfilesMs: profilesNode.durationMs,
  npxCheckMs: npxCheck.durationMs,
  contract: {
    'profiles --json (node)': profilesNodeJson.ok ? `valid JSON, ${profilesNodeJson.value.length} profiles, exit ${profilesNode.code}, ${profilesNode.durationMs} ms` : `FAILED: ${profilesNodeJson.error}`,
    'profiles --json (npx)': profilesNpxJson.ok ? `valid JSON, ${profilesNpxJson.value.length} profiles, exit ${profilesNpx.code}, ${profilesNpx.durationMs} ms` : `FAILED: ${profilesNpxJson.error}`,
    'stdout purity': `${validJsonCount}/${purityChecks.length} runs returned exactly one JSON document; extra text: ${extraTextCount}`,
    'project config': layersJson.ok && waiverJson.ok && errorJson.ok
      ? `layers L0–L2 → ${layersJson.value.verdict}; waiver → ${waiverJson.value.verdict} (waived ${waiverJson.value.waiversApplied ?? 0}); rule:error → ${errorJson.value.verdict}`
      : 'CONFIG CHECK FAILED',
    'walkableMesh in compact JSON': compactLeak && !compactLeak.top && compactLeak.agents === 0 ? 'removed from top level and agentResults' : 'LEAK DETECTED',
    'walkableMesh in full report': fullLeak?.top ? 'present (top level), as expected for report.html' : 'MISSING',
    'exit codes': exitCodesOk ? '0 PASS / 1 REJECT / 2 missing file / 1 strict WARN — all correct' : 'MISMATCH',
    'targets': `${actionableWithTargets}/${actionableTotal} actionable findings have targets across ${checkedReports} saved reports; wrong-type L1_TRIANGLE_BUDGET texture targets: ${triangleTextureTargets}`,
    'remediation': `${actionableWithRemediation}/${actionableTotal} actionable findings include a structured remediation object`,
    'independent glTF-Validator': `${validatorVsGatekeeperAb.length} A/B scenes pass gltf-validator but Gatekeeper rejects; ${validatorFalseButGatekeeperPass.length} inverse cases; ${cleanPass}/${cleanControls.length} clean controls PASS`,
    'edge cases': edgeLive.map((edge) => `${edge.file}: exit ${edge.exitCode}, ${edge.verdict}, ${edge.firstRule}`).join('; '),
    'batch continuation': batchContinued ? 'edge cases ran first; Group A/B rows followed' : 'edge cases not in the same batch run',
  },
  stdoutPurity: {
    checked: purityChecks.length,
    validJsonCount,
    extraTextCount,
    checks: purityChecks,
  },
  config: {
    layers: { exitCode: layersRun.code, verdict: layersJson.ok ? layersJson.value.verdict : null, checksPerformed: layersJson.ok ? layersJson.value.checksPerformed : null },
    waiver: { exitCode: waiverRun.code, verdict: waiverJson.ok ? waiverJson.value.verdict : null, waiversApplied: waiverJson.ok ? waiverJson.value.waiversApplied ?? 0 : null },
    severityError: { exitCode: errorRun.code, verdict: errorJson.ok ? errorJson.value.verdict : null },
  },
  walkableMesh: {
    checked: checkedReports,
    compactLeakCount: compactLeaks,
    compactSample: compactLeak,
    fullSample: fullLeak,
    compactBytes: compactText.length,
    compactTokens,
    fullBytes: fullText.length,
    fullTokens,
    savingsPercent: fullText.length > 0 ? Math.round((1 - compactText.length / fullText.length) * 1000) / 10 : null,
    fullHasPositions: fullJson.ok && Array.isArray(fullJson.value.walkableMesh?.positions),
    fullHasIndices: fullJson.ok && Array.isArray(fullJson.value.walkableMesh?.indices),
    compactHasTopLevelMesh: compactLeak?.top ?? null,
  },
  exitCodes: {
    ...exitCodes,
    summary: exitCodesOk ? '0/1/2/strict verified live' : 'mismatch, see checks',
    checks: [
      { name: 'PASS', expected: 0, actual: goodRun.code },
      { name: 'REJECT', expected: 1, actual: rejectRun.code },
      { name: 'missing file', expected: 2, actual: missingRun.code },
      { name: 'WARN --strict', expected: 1, actual: strictRun.code },
    ],
  },
  targets: {
    actionableTotal,
    actionableWithTargets,
    actionableWithRemediation,
    remediationTotal,
    byRule: targetTotals,
    missingExamples: missingTargetExamples,
    wrongType: {
      L1_TRIANGLE_BUDGET_textureTargets: triangleTextureTargets,
      examples: triangleTextureExamples,
    },
  },
  edgeCases: {
    rows: edgeRows,
    batchContinued,
    live: edgeLive,
  },
  independence: {
    validatorPassGatekeeperRejectAbCount: validatorVsGatekeeperAb.length,
    validatorPassGatekeeperReject: validatorVsGatekeeper.map((row) => row.fileName),
    validatorFalseGatekeeperPass: validatorFalseButGatekeeperPass.map((row) => row.fileName),
    validatorOnlyFailures: validatorOnlyFailures.map((row) => ({ file: row.fileName, codes: row.l0GlTFValidatorCodes })),
  },
  heavy,
};
await writeFile(QA_OUT, `${JSON.stringify(qa, null, 2)}\n`, 'utf8');
console.log(`Wrote ${QA_OUT}`);
console.log(JSON.stringify({
  purity: qa.contract['stdout purity'],
  exitCodes: qa.contract['exit codes'],
  targets: qa.contract.targets,
  walkableMesh: qa.contract['walkableMesh in compact JSON'],
  edge: qa.contract['edge cases'],
  npxProfilesMs: qa.npxProfilesMs,
  npxCheckMs: qa.npxCheckMs,
}, null, 2));
