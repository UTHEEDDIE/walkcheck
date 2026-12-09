#!/usr/bin/env node
/**
 * Adversarial benchmark runner for Walkcheck.
 *
 * Design goals:
 * - one fresh Node process per check, so a crash or OOM cannot kill the batch;
 * - every failure is recorded and the loop continues;
 * - agent JSON and full report JSON are produced by the real CLI, not by a
 *   reimplementation of the report format;
 * - `l0GlTFValidatorPassed` comes from a separate gltf-validator process;
 * - source scenes are only read, never modified.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, open, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { cpus, platform, release, totalmem } from 'node:os';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compactAgentReport } from '../dist/agent-report.js';

interface ClassificationFile {
  excludeFromStats?: Array<{ key: string; duplicateOf?: string; reason?: string }>;
  files?: Record<string, { profile: string; class?: string; why?: string; excludeFromStats?: boolean; duplicateOf?: string }>;
}

interface Options {
  groupA: string;
  groupB: string;
  edgeDir: string | null;
  cleanDir: string | null;
  profile: string;
  classification: string | null;
  outDir: string;
  timeoutMs: number;
  validatorTimeoutMs: number;
  maxFindings: number;
  keepRaw: boolean;
  resume: boolean;
}

interface RunResult {
  code: number | null;
  signal: NodeJS.Signals | null;
  timedOut: boolean;
  spawnError: string | null;
  durationMs: number;
}

interface BenchmarkRow {
  group: 'Group_A' | 'Group_B' | 'Edge_Case' | 'Clean_Control';
  fileName: string;
  relativePath: string;
  fileSizeMB: number;
  executionStatus: 'OK' | 'ERROR' | 'CRASH' | 'TIMEOUT';
  errorText: string;
  durationMs: number;
  rawDurationMs: number | null;
  rawReportBytes: number | null;
  rawReportChars: number | null;
  rawReportTokensEst: number | null;
  agentJsonBytes: number;
  agentJsonChars: number;
  agentJsonTokensEst: number;
  agentJson1000Bytes: number | null;
  agentJson1000TokensEst: number | null;
  l0GlTFValidatorPassed: boolean;
  l0GlTFValidatorErrors: number | null;
  l0GlTFValidatorWarnings: number | null;
  l0GlTFValidatorCodes: string;
  l0GlTFValidatorError: string;
  walkcheckVerdict: 'PASS' | 'WARN' | 'REJECT' | 'ERROR' | 'CRASH' | 'TIMEOUT';
  exitCode: number | null;
  stoppedAt: string | null;
  profile: string;
  triangles: number | null;
  drawCalls: number | null;
  uniqueMaterials: number | null;
  uniqueTextures: number | null;
  estimatedVramMB: number | null;
  maxTextureSize: number | null;
  boundsSizeX: number | null;
  boundsSizeY: number | null;
  boundsSizeZ: number | null;
  boundsMaxDimension: number | null;
  connectedNavmeshPercent: number | null;
  navmeshAreaM2: number | null;
  floorHoleCount: number | null;
  detachedClusterCount: number;
  singleSidedWallCount: number;
  topErrorRules: string;
  topWarnRules: string;
  errorRuleCounts: Record<string, number>;
  warnRuleCounts: Record<string, number>;
  suspiciousFlag: string;
  outOfProfileBounds: boolean;
  targetCoverage: {
    actionableFindings: number;
    findingsWithTargets: number;
    l1WithTargets: number;
    l1Total: number;
    detachedTotal: number;
    detachedWithTargets: number;
    singleSidedTotal: number;
    singleSidedWithTargets: number;
  };
  agentReportPath: string;
  validatorReportPath: string;
  notes: string;
}

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Keep committed benchmark evidence free of local user names and absolute paths. */
function publicPath(value: string | null): string | null {
  if (!value) return null;
  const absolute = resolve(value);
  const rel = relative(REPO_ROOT, absolute);
  if (rel && !rel.startsWith('..') && !rel.startsWith(`..${sep}`)) return rel.split(sep).join('/');
  return basename(absolute);
}

function parseArgs(argv: string[]): Options {
  const defaults: Options = {
    groupA: resolve(REPO_ROOT, 'input_files', 'structured_models'),
    groupB: resolve(REPO_ROOT, 'input_files', 'ai_slop'),
    edgeDir: null,
    cleanDir: null,
    profile: 'playable-interior',
    classification: null,
    outDir: resolve(REPO_ROOT, 'benchmark_results'),
    timeoutMs: 20 * 60 * 1000,
    validatorTimeoutMs: 5 * 60 * 1000,
    maxFindings: 1000,
    keepRaw: false,
    resume: false,
  };
  const args = [...argv];
  while (args.length > 0) {
    const flag = args.shift()!;
    const value = () => {
      const next = args.shift();
      if (next === undefined) throw new Error(`Missing value for ${flag}`);
      return next;
    };
    switch (flag) {
      case '--a': defaults.groupA = resolve(value()); break;
      case '--b': defaults.groupB = resolve(value()); break;
      case '--edge-dir': defaults.edgeDir = resolve(value()); break;
      case '--clean-dir': defaults.cleanDir = resolve(value()); break;
      case '--profile': defaults.profile = value(); break;
      case '--classification': defaults.classification = resolve(value()); break;
      case '--out': defaults.outDir = resolve(value()); break;
      case '--timeout-ms': defaults.timeoutMs = Number(value()); break;
      case '--validator-timeout-ms': defaults.validatorTimeoutMs = Number(value()); break;
      case '--max-findings': defaults.maxFindings = Number(value()); break;
      case '--keep-raw': defaults.keepRaw = true; break;
      case '--resume': defaults.resume = true; break;
      case '--help':
        process.stdout.write(`Usage: npx tsx scripts/run-benchmark.ts [options]\n\n` +
          `  --a <dir>                 Group A directory (default input_files/structured_models)\n` +
          `  --b <dir>                 Group B directory (default input_files/ai_slop)\n` +
          `  --edge-dir <dir>          Optional edge-case directory, run first\n` +
          `  --clean-dir <dir>         Optional PASS-control directory with manifest.json\n` +
          `  --profile <id>            Fallback Walkcheck profile (default playable-interior)\n` +
          `  --classification <file>   Per-file fair-class profile map (scripts/benchmark_profiles.json)\n` +
          `  --out <dir>               Output directory (default ./benchmark_results)\n` +
          `  --timeout-ms <n>          Per-check timeout (default 1200000)\n` +
          `  --validator-timeout-ms <n> gltf-validator timeout (default 300000)\n` +
          `  --max-findings <n>        Findings kept in the agent run (default 1000)\n` +
          `  --keep-raw                Keep full reports and raw stdout (large)\n` +
          `  --resume                  Continue from _progress.jsonl, skip done files\n`);
        process.exit(0);
      default:
        throw new Error(`Unknown argument: ${flag}`);
    }
  }
  if (!Number.isFinite(defaults.timeoutMs) || defaults.timeoutMs < 1000) throw new Error('Invalid --timeout-ms');
  if (!Number.isFinite(defaults.validatorTimeoutMs) || defaults.validatorTimeoutMs < 1000) throw new Error('Invalid --validator-timeout-ms');
  if (!Number.isInteger(defaults.maxFindings) || defaults.maxFindings < 1) throw new Error('Invalid --max-findings');
  return defaults;
}

function slugify(value: string): string {
  const cleaned = value
    .normalize('NFKD')
    .replace(/[^\w.\-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    // Windows silently strips trailing dots/spaces from directory names, which
    // makes the reported path look valid to Node but unreadable in Explorer.
    .replace(/[. ]+$/g, '');
  return cleaned.slice(0, 110).replace(/[. ]+$/g, '') || 'scene';
}

async function findScenes(directory: string): Promise<string[]> {
  const found: string[] = [];
  async function walk(current: string): Promise<void> {
    let entries;
    try {
      entries = await readdir(current, { withFileTypes: true });
    } catch (error) {
      throw new Error(`Cannot read directory ${current}: ${error instanceof Error ? error.message : String(error)}`);
    }
    for (const entry of entries) {
      const absolute = join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(absolute);
      } else if (entry.isFile()) {
        const extension = extname(entry.name).toLowerCase();
        if (extension === '.glb' || extension === '.gltf') found.push(absolute);
      }
    }
  }
  await walk(directory);
  return found.sort((a, b) => a.localeCompare(b, 'en'));
}

async function safeRemove(path: string, options: { recursive?: boolean; force?: boolean }): Promise<void> {
  try {
    await rm(path, options);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return;
    // OneDrive/antivirus can hold a just-written report for a few seconds.
    // Leaving one raw file behind must never abort the benchmark.
    process.stderr.write(`[warn] cleanup failed for ${path}: ${code ?? String(error)}\n`);
  }
}

async function countChars(path: string): Promise<number> {
  const stream = createReadStream(path, { encoding: 'utf8' });
  let chars = 0;
  for await (const chunk of stream) chars += chunk.length;
  return chars;
}

async function killTree(pid: number | undefined): Promise<void> {
  if (!pid) return;
  if (platform() === 'win32') {
    spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
  } else {
    try { process.kill(-pid, 'SIGKILL'); } catch { try { process.kill(pid, 'SIGKILL'); } catch { /* already gone */ } }
  }
}

async function runToFiles(
  command: string,
  args: string[],
  options: { cwd: string; stdoutPath: string; stderrPath: string; timeoutMs: number },
): Promise<RunResult> {
  await mkdir(dirname(options.stdoutPath), { recursive: true });
  const stdoutHandle = await open(options.stdoutPath, 'w');
  const stderrHandle = await open(options.stderrPath, 'w');
  const started = Date.now();
  let timedOut = false;
  let spawnError: string | null = null;
  return await new Promise<RunResult>((resolvePromise) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      windowsHide: true,
      stdio: ['ignore', stdoutHandle.fd, stderrHandle.fd],
    });
    let settled = false;
    const finish = (code: number | null, signal: NodeJS.Signals | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      void stdoutHandle.close();
      void stderrHandle.close();
      resolvePromise({ code, signal, timedOut, spawnError, durationMs: Date.now() - started });
    };
    const timer = setTimeout(() => {
      timedOut = true;
      void killTree(child.pid);
      // If taskkill cannot reap it, do not hang the whole benchmark.
      setTimeout(() => finish(null, null), 5000);
    }, options.timeoutMs);
    child.on('error', (error) => {
      spawnError = error instanceof Error ? error.message : String(error);
      finish(null, null);
    });
    child.on('close', (code, signal) => finish(code, signal));
  });
}

function firstInteger(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const match = value.match(/-?\d+/);
    if (match) return Number(match[0]);
  }
  return 0;
}

function uniqueRules(findings: Array<{ ruleId: string; severity: string }>, severity: 'ERROR' | 'WARN'): { ids: string; counts: Record<string, number> } {
  const counts: Record<string, number> = {};
  for (const finding of findings) {
    if (finding.severity === severity) counts[finding.ruleId] = (counts[finding.ruleId] ?? 0) + 1;
  }
  const ids = Object.keys(counts).sort((a, b) => counts[b]! - counts[a]! || a.localeCompare(b)).join(';');
  return { ids, counts };
}

function targetCoverage(findings: Array<{ ruleId: string; severity: string; targets?: { nodeNames?: string[]; materialNames?: string[]; textureNames?: string[] } }>) {
  const actionable = findings.filter((finding) => finding.severity !== 'INFO');
  const hasTargets = (finding: typeof findings[number]) =>
    Boolean(finding.targets && (finding.targets.nodeNames?.length || finding.targets.materialNames?.length || finding.targets.textureNames?.length));
  const l1 = findings.filter((finding) => finding.severity !== 'INFO' && finding.ruleId.startsWith('L1_'));
  const detached = findings.filter((finding) => finding.ruleId === 'L2_DETACHED_CLUSTERS');
  const singleSided = findings.filter((finding) => finding.ruleId === 'L3_SINGLE_SIDED_WALLS');
  return {
    actionableFindings: actionable.length,
    findingsWithTargets: actionable.filter(hasTargets).length,
    l1WithTargets: l1.filter(hasTargets).length,
    l1Total: l1.length,
    detachedTotal: detached.length,
    detachedWithTargets: detached.filter(hasTargets).length,
    singleSidedTotal: singleSided.length,
    singleSidedWithTargets: singleSided.filter(hasTargets).length,
  };
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const classification: ClassificationFile | null = options.classification
    ? JSON.parse(await readFile(options.classification, 'utf8')) as ClassificationFile
    : null;
  const excludedKeys = new Set<string>([
    ...(classification?.excludeFromStats ?? []).map((entry) => entry.key),
    ...Object.entries(classification?.files ?? {})
      .filter(([, entry]) => entry.excludeFromStats === true)
      .map(([key]) => key),
  ]);
  const dateTag = new Date().toISOString().replace(/[:.]/g, '-');
  const runDir = join(options.outDir, '_runs', dateTag);
  const progressPath = join(options.outDir, '_progress.jsonl');
  const jsonPath = join(options.outDir, 'benchmark_raw.json');
  await mkdir(runDir, { recursive: true });
  await mkdir(options.outDir, { recursive: true });
  const previousResults: BenchmarkRow[] = [];
  if (options.resume && existsSync(progressPath)) {
    const lines = (await readFile(progressPath, 'utf8')).split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      try {
        const row = JSON.parse(line) as BenchmarkRow;
        if (row.group && row.relativePath) previousResults.push(row);
      } catch {
        // A process killed mid-write can leave one truncated JSONL line.
      }
    }
  } else {
    await writeFile(progressPath, '', 'utf8');
  }
  const doneKeys = new Set(previousResults.map((row) => `${row.group}|${row.relativePath}`));

  const groups: Array<{ id: BenchmarkRow['group']; directory: string; profile: string }> = [];
  if (options.edgeDir) groups.push({ id: 'Edge_Case', directory: options.edgeDir, profile: options.profile });
  if (options.cleanDir) groups.push({ id: 'Clean_Control', directory: options.cleanDir, profile: 'playable-interior' });
  groups.push({ id: 'Group_A', directory: options.groupA, profile: options.profile });
  groups.push({ id: 'Group_B', directory: options.groupB, profile: options.profile });

  const gitCommit = (() => {
    const result = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8', windowsHide: true });
    return result.status === 0 ? result.stdout.trim() : null;
  })();
  const packageVersion = JSON.parse(await readFile(resolve(REPO_ROOT, 'package.json'), 'utf8')).version as string;
  const metadata = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    repoRoot: '.',
    tool: {
      name: 'walkcheck',
      version: packageVersion,
      gitCommit,
      node: process.version,
      platform: `${platform()} ${release()}`,
      cpu: cpus()[0]?.model ?? 'unknown',
      cpuCount: cpus().length,
      totalMemoryMB: Math.round(totalmem() / 1024 / 1024),
    },
    profile: options.profile,
    classification: publicPath(options.classification),
    excludedFromStats: [...excludedKeys],
    command: process.argv.join(' '),
    options: {
      ...options,
      groupA: publicPath(options.groupA),
      groupB: publicPath(options.groupB),
      edgeDir: publicPath(options.edgeDir),
      cleanDir: publicPath(options.cleanDir),
      classification: publicPath(options.classification),
      outDir: publicPath(options.outDir),
    },
    environment: {
      WALKCHECK_MEMORY_HEADROOM_MB: process.env.WALKCHECK_MEMORY_HEADROOM_MB ?? null,
      WALKCHECK_WORKING_SET_MULTIPLIER: process.env.WALKCHECK_WORKING_SET_MULTIPLIER ?? null,
    },
    runDir: publicPath(runDir),
    groups: Object.fromEntries(groups.map((group) => [group.id, publicPath(group.directory)])),
    results: previousResults,
    edgeCases: [] as string[],
  };

  const results: BenchmarkRow[] = previousResults;
  let index = 0;
  for (const group of groups) {
    const scenes = await findScenes(group.directory);
    let profileByFile = new Map<string, string>();
    if (group.id === 'Clean_Control' && existsSync(join(group.directory, 'manifest.json'))) {
      try {
        const manifest = JSON.parse(await readFile(join(group.directory, 'manifest.json'), 'utf8')) as Array<{ file: string; profile: string }>;
        profileByFile = new Map(manifest.map((entry) => [entry.file, entry.profile]));
      } catch {
        // Fall back to the group profile if the optional manifest is malformed.
      }
    }
    if (classification?.files && (group.id === 'Group_A' || group.id === 'Group_B')) {
      for (const [key, entry] of Object.entries(classification.files)) {
        const [groupId, ...rest] = key.split('/');
        if (groupId === group.id) profileByFile.set(rest.join('/'), entry.profile);
      }
    }
    process.stdout.write(`\n[${group.id}] ${scenes.length} scene(s) in ${group.directory}\n`);
    for (const scene of scenes) {
      const sceneBase = basename(scene);
      const classKey = `${group.id}/${sceneBase}`;
      if (excludedKeys.has(classKey)) {
        process.stdout.write(`[skip] ${classKey} excluded from statistics (duplicate)\n`);
        continue;
      }
      const mappedProfile = profileByFile.get(sceneBase);
      if (classification && (group.id === 'Group_A' || group.id === 'Group_B') && !mappedProfile) {
        process.stderr.write(`[warn] no classification for ${classKey}; using ${group.profile}\n`);
      }
      index += 1;
      const sceneStat = await stat(scene).catch(() => null);
      const fileSizeMB = sceneStat ? Math.round(sceneStat.size / 1024 / 1024 * 1000) / 1000 : 0;
      const relativePath = relative(dirname(group.directory), scene).split(sep).join('/');
      const sceneProfile = mappedProfile ?? group.profile;
      if (doneKeys.has(`${group.id}|${relativePath}`)) {
        process.stdout.write(`[${index}] ${group.id}/${basename(scene)} ... skip (already done)\n`);
        continue;
      }
      const slug = `${String(index).padStart(3, '0')}_${slugify(basename(scene, extname(scene)))}`;
      const caseDir = join(runDir, group.id, slug);
      const agentDir = join(caseDir, 'agent');
      const rawDir = join(caseDir, 'raw');
      const agentStdout = join(agentDir, 'stdout.json');
      const agentStderr = join(agentDir, 'stderr.log');
      const rawStdout = join(rawDir, 'stdout.json');
      const rawStderr = join(rawDir, 'stderr.log');
      await mkdir(agentDir, { recursive: true });
      await mkdir(rawDir, { recursive: true });

      process.stdout.write(`[${index}] ${group.id}/${basename(scene)} ... `);
      const started = Date.now();
      const agentRun = await runToFiles(process.execPath, [
        'dist/cli.js', 'check', scene,
        '--profile', sceneProfile,
        '--json', '--no-html',
        '--max-findings', String(options.maxFindings),
        '--out', agentDir,
      ], {
        cwd: REPO_ROOT,
        stdoutPath: agentStdout,
        stderrPath: agentStderr,
        timeoutMs: options.timeoutMs,
      });

      let report: any = null;
      let parseError = '';
      if (agentRun.code === 0 || agentRun.code === 1) {
        try {
          report = JSON.parse(await readFile(agentStdout, 'utf8'));
        } catch (error) {
          parseError = error instanceof Error ? error.message : String(error);
        }
      } else if (agentRun.code === 2) {
        try {
          const errorPayload = JSON.parse(await readFile(agentStdout, 'utf8'));
          parseError = errorPayload?.error?.message ?? 'launch error (exit 2)';
        } catch {
          parseError = (await readFile(agentStderr, 'utf8').catch(() => '')).trim() || 'launch error (exit 2)';
        }
      }

      let executionStatus: BenchmarkRow['executionStatus'];
      if (agentRun.timedOut) executionStatus = 'TIMEOUT';
      else if (agentRun.spawnError) executionStatus = 'CRASH';
      else if (agentRun.code !== 0 && agentRun.code !== 1) executionStatus = 'ERROR';
      else if (!report) executionStatus = 'CRASH';
      else if (report.stoppedAt === 'L0') executionStatus = 'ERROR';
      else executionStatus = 'OK';

      const findings = Array.isArray(report?.findings) ? report.findings as Array<{ ruleId: string; severity: string; measured?: unknown; targets?: any }> : [];
      const errorRules = uniqueRules(findings, 'ERROR');
      const warnRules = uniqueRules(findings, 'WARN');
      const coverage = targetCoverage(findings);
      const metrics = report?.metrics ?? null;
      const bounds = metrics?.boundsMeters?.size ?? null;
      const maxDimension = bounds ? Math.max(...bounds) : null;
      const connected = metrics
        ? (typeof metrics.walkableAreaPercent === 'number'
          ? metrics.walkableAreaPercent
          : (typeof metrics.navmeshAreaM2 === 'number' && metrics.navmeshAreaM2 > 0 && typeof metrics.mainConnectedAreaM2 === 'number'
            ? Math.round(metrics.mainConnectedAreaM2 / metrics.navmeshAreaM2 * 1000) / 10
            : null))
        : null;

      const suspect: string[] = [];
      if (!metrics) suspect.push('NO_METRICS');
      if (metrics && metrics.triangles === 0) suspect.push('EMPTY_SCENE');
      if (maxDimension !== null && maxDimension > 0 && maxDimension < 1) suspect.push('SMALL_PROP_LT_1M');
      if (maxDimension !== null && maxDimension >= 1 && maxDimension < 4) suspect.push('SMALL_BOUNDS_LT_4M');
      if (maxDimension !== null && maxDimension > 500) suspect.push('EXPLODED_SCALE_GT_500M');
      if (bounds && bounds[1] < 2 && Math.max(bounds[0], bounds[2]) > 10) suspect.push('FLAT_2_5D');
      if (metrics && (metrics.navmeshAreaM2 === 0 || metrics.navmeshAreaM2 == null)) suspect.push('NO_NAVMESH');
      if (metrics && typeof metrics.navmeshAreaM2 === 'number' && metrics.navmeshAreaM2 > 0 && metrics.navmeshAreaM2 < 1) {
        suspect.push('TINY_NAVMESH_LT_1M2');
      }
      if (findings.some((finding) => finding.ruleId === 'L2_SCALE_ANOMALY' && finding.severity === 'ERROR')) {
        suspect.push('SCALE_ANOMALY_ERROR');
      }
      if (report?.stoppedAt === 'L0' && findings.some((finding) => finding.ruleId === 'L0_RESOURCE_PREFLIGHT')) {
        suspect.push('WALKCHECK_PREFLIGHT_LIMIT');
      }
      if (report?.stoppedAt === 'L0' && findings.some((finding) => /^L0_(TEXTURE_BYTES_LIMIT|TEXTURE_COUNT_LIMIT|COMBINED_BYTES_LIMIT|MEMORY_BUDGET|JSON_HEAP_LIMIT)$/.test(finding.ruleId))) {
        suspect.push('WALKCHECK_INPUT_LIMIT');
      }
      const profileBounds = report?.profileBounds;
      const outOfProfileBounds = Boolean(profileBounds && bounds
        && (bounds[0] > profileBounds.maxX || bounds[1] > profileBounds.maxY || bounds[2] > profileBounds.maxZ));

      const detachedFinding = findings.find((finding) => finding.ruleId === 'L2_DETACHED_CLUSTERS');
      const singleSidedFinding = findings.find((finding) => finding.ruleId === 'L3_SINGLE_SIDED_WALLS');
      const detachedClusterCount = detachedFinding ? firstInteger(detachedFinding.measured) : 0;
      const singleSidedWallCount = singleSidedFinding ? firstInteger(singleSidedFinding.measured) : 0;

      // Exact bytes an agent gets at the documented default of 25 findings.
      // Keep the 1000-finding run in separate columns; mixing the two was a
      // real reporting bug in the first benchmark.
      let agentCompactText = '';
      let agentCompact1000Text = '';
      let agentJson1000Bytes: number | null = null;
      if (report) {
        const compact25 = compactAgentReport(report, 25);
        if (typeof report.totalFindings === 'number') {
          compact25.totalFindings = report.totalFindings;
          compact25.findingsTruncated = report.findings.length > 25 || report.findingsTruncated === true;
        }
        agentCompactText = `${JSON.stringify(compact25, null, 2)}\n`;
        agentCompact1000Text = `${JSON.stringify(report, null, 2)}\n`;
        agentJson1000Bytes = Buffer.byteLength(agentCompact1000Text, 'utf8');
      }
      const agentCompactChars = agentCompactText.length;
      const agentCompact1000Chars = agentCompact1000Text.length;
      const agentJsonBytes = Buffer.byteLength(agentCompactText, 'utf8');

      // Full report run. We only need its size, so the potentially huge
      // walkableMesh payload never has to enter this parent process.
      // A timed-out/crashed agent run is not repeated: that could double a
      // 20-minute worst case and does not add useful information.
      let rawRun: RunResult | null = null;
      let rawReportBytes: number | null = null;
      let rawReportChars: number | null = null;
      let rawError = '';
      if (executionStatus !== 'TIMEOUT' && executionStatus !== 'CRASH') {
        rawRun = await runToFiles(process.execPath, [
          'dist/cli.js', 'check', scene,
          '--profile', sceneProfile,
          '--no-html',
          '--out', rawDir,
        ], {
          cwd: REPO_ROOT,
          stdoutPath: rawStdout,
          stderrPath: rawStderr,
          timeoutMs: options.timeoutMs,
        });
        if (rawRun.code === 0 || rawRun.code === 1) {
          rawReportBytes = await stat(rawStdout).then((info) => info.size).catch(() => null);
          rawReportChars = await countChars(rawStdout).catch(() => null);
        }
        rawError = rawRun.timedOut
          ? 'full report run timed out'
          : rawRun.spawnError
            ? `full report run failed: ${rawRun.spawnError}`
            : rawRun.code !== 0 && rawRun.code !== 1
              ? `full report run exit ${rawRun.code}`
              : '';
        if (rawError) suspect.push('RAW_REPORT_RUN_FAILED');
      } else {
        rawError = executionStatus === 'TIMEOUT' ? 'agent run timed out; raw report skipped' : 'agent run crashed; raw report skipped';
      }

      // Independent L0 validator, in its own process.
      const validatorStdout = join(caseDir, 'validator.stdout.json');
      const validatorStderr = join(caseDir, 'validator.stderr.log');
      const validatorRun = await runToFiles(process.execPath, [
        'scripts/validate-gltf.mjs', scene,
      ], {
        cwd: REPO_ROOT,
        stdoutPath: validatorStdout,
        stderrPath: validatorStderr,
        timeoutMs: options.validatorTimeoutMs,
      });
      let validator: any = null;
      if (validatorRun.code === 0) {
        try { validator = JSON.parse(await readFile(validatorStdout, 'utf8')); } catch { validator = null; }
      }
      const validatorPassed = Boolean(validator?.ok && validator.numErrors === 0);
      const validatorCodes = Array.isArray(validator?.messages)
        ? [...new Set(validator.messages.filter((message: any) => message.severity === 0).map((message: any) => message.code))].slice(0, 20).join(';')
        : '';

      const notes: string[] = [];
      if (parseError) notes.push(`agent JSON: ${parseError}`);
      if (agentRun.code === 2) notes.push(`launch error: ${parseError}`);
      if (rawError) notes.push(rawError);
      if (validatorRun.timedOut) notes.push('validator timed out');
      else if (validatorRun.spawnError) notes.push(`validator failed: ${validatorRun.spawnError}`);
      else if (!validator) notes.push('validator returned no parseable JSON');
      else if (!validator.ok) notes.push(`validator error: ${validator.error}`);
      if (agentRun.timedOut) notes.push('agent run timed out');
      if (agentRun.spawnError) notes.push(`agent run failed: ${agentRun.spawnError}`);
      if (executionStatus === 'ERROR' && report?.stoppedAt === 'L0') {
        notes.push(`L0 stop: ${findings.map((finding) => finding.ruleId).join(';')}`);
      }

      const row: BenchmarkRow = {
        group: group.id,
        fileName: basename(scene),
        relativePath,
        fileSizeMB,
        executionStatus,
        errorText: [...new Set([
          ...findings.filter((finding) => finding.severity === 'ERROR').map((finding) => `${finding.ruleId}: ${(finding as any).message ?? ''}`.trim()),
          ...(parseError ? [parseError] : []),
          ...(rawError ? [rawError] : []),
          ...notes.filter((note) => note.startsWith('validator error')),
        ])].join(' | ').slice(0, 4000),
        durationMs: agentRun.durationMs,
        rawDurationMs: rawRun?.durationMs ?? null,
        rawReportBytes,
        rawReportChars,
        rawReportTokensEst: rawReportChars !== null ? Math.ceil(rawReportChars / 4) : null,
        agentJsonBytes,
        agentJsonChars: agentCompactChars,
        agentJsonTokensEst: Math.ceil(agentCompactChars / 4),
        agentJson1000Bytes,
        agentJson1000TokensEst: agentCompact1000Chars > 0 ? Math.ceil(agentCompact1000Chars / 4) : null,
        l0GlTFValidatorPassed: validatorPassed,
        l0GlTFValidatorErrors: validator?.ok ? validator.numErrors : null,
        l0GlTFValidatorWarnings: validator?.ok ? validator.numWarnings : null,
        l0GlTFValidatorCodes: validatorCodes,
        l0GlTFValidatorError: validator?.ok ? '' : (validator?.error ?? (validatorRun.timedOut ? 'timeout' : 'no result')),
        walkcheckVerdict: report?.verdict ?? (executionStatus === 'TIMEOUT' ? 'TIMEOUT' : executionStatus === 'CRASH' ? 'CRASH' : 'ERROR'),
        exitCode: agentRun.code,
        stoppedAt: report?.stoppedAt ?? null,
        profile: report?.profile ?? sceneProfile,
        triangles: metrics?.triangles ?? null,
        drawCalls: metrics?.drawCalls ?? null,
        uniqueMaterials: metrics?.uniqueMaterials ?? null,
        uniqueTextures: metrics?.uniqueTextures ?? null,
        estimatedVramMB: metrics?.estimatedVramMB ?? null,
        maxTextureSize: metrics?.maxTextureSize ?? null,
        boundsSizeX: bounds?.[0] ?? null,
        boundsSizeY: bounds?.[1] ?? null,
        boundsSizeZ: bounds?.[2] ?? null,
        boundsMaxDimension: maxDimension,
        connectedNavmeshPercent: connected,
        navmeshAreaM2: metrics?.navmeshAreaM2 ?? null,
        floorHoleCount: metrics?.floorHoleCount ?? null,
        detachedClusterCount,
        singleSidedWallCount,
        topErrorRules: errorRules.ids,
        topWarnRules: warnRules.ids,
        errorRuleCounts: errorRules.counts,
        warnRuleCounts: warnRules.counts,
        suspiciousFlag: suspect.join(';'),
        outOfProfileBounds,
        targetCoverage: coverage,
        agentReportPath: publicPath(join(agentDir, 'report.json'))!,
        validatorReportPath: publicPath(validatorStdout)!,
        notes: notes.join(' | '),
      };

      results.push(row);
      await writeFile(progressPath, `${JSON.stringify(row)}\n`, { flag: 'a' });
      metadata.results = results;
      metadata.edgeCases = results.filter((entry) => entry.group === 'Edge_Case').map((entry) => entry.fileName);
      await writeFile(jsonPath, `${JSON.stringify(metadata, null, 2)}\n`, 'utf8');
      process.stdout.write(`${executionStatus}/${row.walkcheckVerdict} exit=${row.exitCode} ${row.durationMs}ms raw=${row.rawReportTokensEst ?? '-'}tok agent=${row.agentJsonTokensEst}tok\n`);

      if (!options.keepRaw) {
        await safeRemove(rawStdout, { force: true });
        await safeRemove(rawStderr, { force: true });
        await safeRemove(rawDir, { recursive: true, force: true });
      }
    }
  }

  metadata.results = results;
  metadata.edgeCases = results.filter((row) => row.group === 'Edge_Case').map((row) => row.fileName);
  await writeFile(jsonPath, `${JSON.stringify(metadata, null, 2)}\n`, 'utf8');
  process.stdout.write(`\nWrote ${jsonPath}\n`);
  const byStatus = results.reduce<Record<string, number>>((accumulator, row) => {
    accumulator[row.executionStatus] = (accumulator[row.executionStatus] ?? 0) + 1;
    return accumulator;
  }, {});
  process.stdout.write(`Rows: ${results.length}; statuses: ${JSON.stringify(byStatus)}\n`);
}

await main();
