#!/usr/bin/env node
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { dirname, resolve } from 'node:path';
import { Command, CommanderError } from 'commander';
import {
  AgentLaunchError,
  agentErrorPayload,
  classifyLaunchError,
  compactAgentReport,
  DEFAULT_AGENT_MAX_FINDINGS,
  exitCodeForReport,
  launchErrorFromReport,
  makeMinimalMarkdownReport,
} from './agent-report.js';
import {
  applyConfigToProfile,
  applyConfigToReport,
  loadProjectConfig,
  parseProjectConfig,
  withCommandLineBudgetOverrides,
  type CommandLineBudgetOverrides,
} from './config.js';
import { DEFAULT_MAX_INPUT_MIB, MAX_CONFIGURED_INPUT_MIB } from './limits.js';
import {
  createProjectProfile,
  DEFAULT_PROFILE,
  listProfileSummaries,
  loadProfile,
} from './profile.js';

const program = new Command();
const VERSION = '0.0.1';

function reportLaunchError(error: unknown, json: boolean): void {
  const launch = classifyLaunchError(error);
  if (json) {
    process.stdout.write(`${JSON.stringify(agentErrorPayload(launch))}\n`);
  } else {
    process.stderr.write(`walkcheck: ${launch.message}\n`);
  }
  process.exitCode = 2;
}

function validMaxInputMiB(value: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_CONFIGURED_INPUT_MIB) {
    throw new AgentLaunchError('INVALID_ARGUMENT', `--max-input-mib must be a whole number from 1 to ${MAX_CONFIGURED_INPUT_MIB}.`);
  }
  return parsed;
}

function validMaxFindings(value: string | undefined, json: boolean): number | undefined {
  if (value === undefined) return json ? DEFAULT_AGENT_MAX_FINDINGS : undefined;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new AgentLaunchError('INVALID_ARGUMENT', '--max-findings must be a positive whole number.');
  }
  return parsed;
}

function validPositiveOption(value: string | undefined, option: string, integer = false): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0 || (integer && !Number.isInteger(parsed))) {
    throw new AgentLaunchError('INVALID_ARGUMENT', `${option} must be a positive ${integer ? 'whole ' : ''}number.`);
  }
  return parsed;
}

function validNonNegativeOption(value: string | undefined, option: string): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new AgentLaunchError('INVALID_ARGUMENT', `${option} must be a finite non-negative number.`);
  }
  return parsed;
}

program
  .name('walkcheck')
  .description('Local validator for game-ready glTF scenes, with a compact agent mode')
  .version(VERSION);
// Subcommands inherit the override callback at creation time; set it before
// registering them so missing-argument and unknown-option errors are handled
// by the launch-error contract instead of Commander's default exit(1).
program.exitOverride();

program
  .command('check <scene>')
  .description('Check a scene and optionally emit compact JSON for an agent')
  .option('-p, --profile <profile>', `Built-in/project profile ID or a JSON profile path (default: ${DEFAULT_PROFILE})`)
  .option('--config <file>', 'Project config (default: ./walkcheck.config.json when present)')
  .option('--max-triangles <count>', 'One-check triangle budget override')
  .option('--max-draw-calls <count>', 'One-check draw-call budget override')
  .option('--max-vram-mb <MiB>', 'One-check estimated VRAM budget override')
  .option('--max-texture-size <pixels>', 'One-check maximum texture dimension override')
  .option('--out <directory>', 'Directory for report.json, report.md and report.html', './output')
  .option('--max-input-mib <MiB>', `Maximum combined scene and resource size (1-${MAX_CONFIGURED_INPUT_MIB} MiB)`, String(DEFAULT_MAX_INPUT_MIB))
  .option('--json', 'Print only one valid JSON document to stdout; logs go to stderr')
  .option('--format <format>', 'Output format: json (default) or sarif')
  .option('--map <file>', 'Write a 2D top-down SVG map of walkable/navmesh findings')
  .option('--no-html', 'Do not generate report.html')
  .option('--max-findings <N>', 'Maximum findings in the JSON report (default 25 with --json)')
  .option('--strict', 'Exit 1 on WARN as well as REJECT')
  .option('--fail-on-warn', 'Same as --strict')
  .action(async (scene: string, options: {
    profile?: string;
    config?: string;
    maxTriangles?: string;
    maxDrawCalls?: string;
    maxVramMb?: string;
    maxTextureSize?: string;
    out?: string;
    maxInputMib: string;
    json?: boolean;
    format?: string;
    map?: string;
    html?: boolean;
    maxFindings?: string;
    strict?: boolean;
    failOnWarn?: boolean;
  }) => {
    try {
      const json = options.json === true;
      const maxInputMiB = validMaxInputMiB(options.maxInputMib);
      const maxFindings = validMaxFindings(options.maxFindings, json);
      const failOnWarn = options.strict === true || options.failOnWarn === true;
      const projectConfig = await loadProjectConfig(options.config);
      const budgetOverrides: CommandLineBudgetOverrides = {};
      const maxTriangles = validPositiveOption(options.maxTriangles, '--max-triangles', true);
      const maxDrawCalls = validPositiveOption(options.maxDrawCalls, '--max-draw-calls', true);
      const maxVramMB = validPositiveOption(options.maxVramMb, '--max-vram-mb');
      const maxTextureSize = validPositiveOption(options.maxTextureSize, '--max-texture-size', true);
      if (maxTriangles !== undefined) budgetOverrides.maxTriangles = maxTriangles;
      if (maxDrawCalls !== undefined) budgetOverrides.maxDrawCalls = maxDrawCalls;
      if (maxVramMB !== undefined) budgetOverrides.maxVramMB = maxVramMB;
      if (maxTextureSize !== undefined) budgetOverrides.maxTextureSize = maxTextureSize;
      const config = withCommandLineBudgetOverrides(projectConfig, budgetOverrides);
      const profileInput = options.profile ?? config?.extends ?? DEFAULT_PROFILE;
      const { preflightL0 } = await import('./l0-preflight.js');
      const fastL0 = await preflightL0(scene, profileInput, { maxInputMiB, config });
      let sourceReport = fastL0;
      if (!sourceReport) {
        const { analyzeSceneFile } = await import('./analysis.js');
        sourceReport = await analyzeSceneFile(scene, profileInput, { maxInputMiB, config });
      }
      const report = applyConfigToReport(sourceReport, config);
      const launchError = launchErrorFromReport(report);
      if (launchError) throw launchError;

      const exitCode = exitCodeForReport(report, failOnWarn);
      const format = options.format ?? 'json';
      if (format !== 'json' && format !== 'sarif') throw new AgentLaunchError('INVALID_ARGUMENT', '--format must be json or sarif.');
      const outputReport = maxFindings !== undefined
        ? compactAgentReport(report, maxFindings)
        : report;
      const output = format === 'sarif'
        ? `${JSON.stringify((await import('./sarif.js')).reportToSarif(report), null, 2)}\n`
        : `${JSON.stringify(outputReport, null, 2)}\n`;
      const outputDirectory = resolve(options.out ?? './output');
      await mkdir(outputDirectory, { recursive: true });
      await writeFile(resolve(outputDirectory, format === 'sarif' ? 'report.sarif' : 'report.json'), output, 'utf8');
      if (format === 'json') {
        const markdown = report.stoppedAt === 'L0'
          ? makeMinimalMarkdownReport(report)
          : await import('./report-package.js').then(({ makeMarkdownRepairReport }) =>
            makeMarkdownRepairReport(outputReport as unknown as Record<string, unknown>));
        await writeFile(resolve(outputDirectory, 'report.md'), markdown, 'utf8');
      }
      if (options.html !== false) {
        const { generateReportHtml } = await import('./report-html.js');
        const html = await generateReportHtml(report);
        await writeFile(resolve(outputDirectory, 'report.html'), html, 'utf8');
      }
      if (options.map) {
        const { renderWalkableSvg } = await import('./svg-map.js');
        await writeFile(resolve(options.map), renderWalkableSvg(report), 'utf8');
      }
      process.stdout.write(output);
      process.stderr.write(`Saved ${format === 'sarif' ? 'report.sarif' : 'report.json'}${format === 'json' && options.html !== false ? ', report.md, and report.html' : format === 'json' ? ' and report.md' : ''} to ${outputDirectory}\n`);
      process.exitCode = exitCode;
    } catch (error) {
      reportLaunchError(error, options.json === true);
    }
  });

program
  .command('fix <scene>')
  .description('Apply safe, non-destructive fixes (ground alignment, negative scale, orphan textures) to a COPY')
  .option('-p, --profile <profile>', `Built-in/project profile ID or a JSON profile path (default: ${DEFAULT_PROFILE})`)
  .option('--config <file>', 'Project config (default: ./walkcheck.config.json when present)')
  .option('--out <file>', 'Output .glb path (required; the input is never modified)')
  .option('--json', 'Print the post-fix report JSON')
  .action(async (scene: string, options: { profile?: string; config?: string; out?: string; json?: boolean }) => {
    try {
      if (!options.out || !options.out.toLowerCase().endsWith('.glb')) throw new AgentLaunchError('INVALID_ARGUMENT', 'walkcheck fix requires --out <file.glb>.');
      const [{ NodeIO }, { ALL_EXTENSIONS }] = await Promise.all([import('@gltf-transform/core'), import('@gltf-transform/extensions')]);
      const { applySafeFixes } = await import('./safe-fix.js');
      const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
      const document = await io.read(scene);
      const actions = await applySafeFixes(document);
      await mkdir(dirname(resolve(options.out)), { recursive: true });
      await writeFile(resolve(options.out), await io.writeBinary(document));
      const config = await loadProjectConfig(options.config);
      const { analyzeSceneFile } = await import('./analysis.js');
      const report = applyConfigToReport(await analyzeSceneFile(options.out, options.profile ?? config?.extends ?? DEFAULT_PROFILE, { config }), config);
      const payload = { output: resolve(options.out), actions, report };
      if (options.json) process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
      else process.stdout.write(`Fixed ${actions.length} item(s) into ${resolve(options.out)}: ${report.verdict}\n`);
      process.exitCode = report.verdict === 'REJECT' ? 1 : 0;
    } catch (error) {
      reportLaunchError(error, options.json === true);
    }
  });

program
  .command('optimize <scene>')
  .description('Optimize a COPY with gltfpack/meshoptimizer: geometry, quantization and optional texture compression')
  .option('--out <file>', 'Output .glb or .gltf path (required; the input is never modified)')
  .option('--textures <mode>', 'Texture mode: keep, ktx2 or webp', 'keep')
  .option('--simplify <ratio>', 'Simplify meshes to a triangle ratio greater than 0 and less than 1')
  .option('--gltfpack <path>', 'Path to a native gltfpack binary; otherwise PATH or the npm package is used')
  .option('--force', 'Overwrite an existing output file')
  .option('--verbose', 'Print gltfpack statistics')
  .option('--json', 'Print a machine-readable optimization result')
  .action(async (scene: string, options: {
    out?: string;
    textures?: string;
    simplify?: string;
    gltfpack?: string;
    force?: boolean;
    verbose?: boolean;
    json?: boolean;
  }) => {
    try {
      if (!options.out) throw new AgentLaunchError('INVALID_ARGUMENT', 'walkcheck optimize requires --out <file.glb|file.gltf>.');
      const simplify = options.simplify === undefined ? undefined : Number(options.simplify);
      const { optimizeScene } = await import('./optimize.js');
      const result = await optimizeScene({
        inputPath: scene,
        outputPath: options.out,
        textures: (options.textures ?? 'keep') as 'keep' | 'ktx2' | 'webp',
        ...(simplify !== undefined ? { simplify } : {}),
        ...(options.force ? { force: true } : {}),
        ...(options.gltfpack ? { gltfpackPath: options.gltfpack } : {}),
        ...(options.verbose ? { verbose: true } : {}),
      });
      if (options.json) {
        process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
      } else {
        const change = result.inputBytes > 0 ? Math.round((1 - result.outputBytes / result.inputBytes) * 1000) / 10 : 0;
        process.stdout.write(`Optimized ${result.inputPath} -> ${result.outputPath}\n`);
        process.stdout.write(`${result.inputBytes} -> ${result.outputBytes} bytes (${change >= 0 ? `${change}% smaller` : `${Math.abs(change)}% larger`}) via ${result.tool} gltfpack\n`);
        process.stdout.write(`Next: walkcheck check ${result.outputPath} --profile playable-interior --json --no-html\n`);
        if (options.verbose) {
          if (result.stdout) process.stderr.write(result.stdout);
          if (result.stderr) process.stderr.write(result.stderr);
        }
      }
      if (result.textureNote) process.stderr.write(`walkcheck optimize: ${result.textureNote}\n`);
      process.exitCode = 0;
    } catch (error) {
      reportLaunchError(error, options.json === true);
    }
  });

program
  .command('diff <before> <after>')
  .description('Compare two Walkcheck JSON reports: FIXED, REMAINING and NEW regressions')
  .option('--json', 'Print a machine-readable diff')
  .action(async (beforePath: string, afterPath: string, options: { json?: boolean }) => {
    try {
      const { readFile } = await import('node:fs/promises');
      const before = JSON.parse(await readFile(resolve(beforePath), 'utf8')) as { findings?: Array<{ ruleId: string; severity?: string; position?: unknown; targets?: unknown }>; findingsTruncated?: boolean };
      const after = JSON.parse(await readFile(resolve(afterPath), 'utf8')) as { findings?: Array<{ ruleId: string; severity?: string; position?: unknown; targets?: unknown }>; findingsTruncated?: boolean };
      const truncated = { before: before.findingsTruncated === true, after: after.findingsTruncated === true };
      if (truncated.before || truncated.after) process.stderr.write('walkcheck diff: warning: one or both reports are truncated; use a full report.json for a complete diff.\n');
      const key = (finding: { ruleId: string; position?: unknown; targets?: unknown }): string => JSON.stringify([finding.ruleId, finding.position ?? null, finding.targets ?? null]);
      const beforeFindings = (before.findings ?? []).filter((finding) => finding.severity !== 'INFO');
      const afterFindings = (after.findings ?? []).filter((finding) => finding.severity !== 'INFO');
      const beforeKeys = new Set(beforeFindings.map(key));
      const afterKeys = new Set(afterFindings.map(key));
      const fixed = beforeFindings.filter((finding) => !afterKeys.has(key(finding)));
      const remaining = afterFindings.filter((finding) => beforeKeys.has(key(finding)));
      const regressions = afterFindings.filter((finding) => !beforeKeys.has(key(finding)));
      const payload = { fixed: fixed.map((finding) => finding.ruleId), remaining: remaining.map((finding) => finding.ruleId), regressions: regressions.map((finding) => finding.ruleId), counts: { fixed: fixed.length, remaining: remaining.length, regressions: regressions.length }, truncated };
      process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
      process.exitCode = regressions.length > 0 ? 1 : 0;
    } catch (error) {
      reportLaunchError(error, options.json === true);
    }
  });

program
  .command('profiles')
  .description('List built-in and project profiles, budgets and scene naming rules')
  .option('--json', 'Print a JSON array of profile summaries')
  .action(async (options: { json?: boolean }) => {
    try {
      const profiles = await listProfileSummaries();
      if (options.json) {
        process.stdout.write(`${JSON.stringify(profiles, null, 2)}\n`);
        return;
      }
      for (const profile of profiles) {
        process.stdout.write(`${profile.id} — ${profile.name} (${profile.source}, ${profile.assetType}, ${profile.scope})\n`);
        process.stdout.write(`  layers: ${profile.enabledLayers.join('/')}; use: ${profile.useCase}\n`);
        process.stdout.write(`  bounds: ${profile.boundsRangeMeters.min}-${profile.boundsRangeMeters.max} m; VRAM ${profile.budgets.maxVramMB} MiB (${profile.vramMode}); triangles ${profile.budgets.maxTriangles}\n`);
        process.stdout.write(`  tags: ${profile.requiredNodes.map((rule) => `${rule.prefix}>=${rule.min}${rule.mustBeReachable ? ' reachable' : ''}`).join(', ') || 'none'}; exclude: ${profile.naming.excludeNodePrefixes.join(', ') || 'none'}\n`);
      }
    } catch (error) {
      reportLaunchError(error, options.json === true);
    }
  });

const profileCommand = program
  .command('profile')
  .description('Create and manage project profiles');

profileCommand
  .command('create <id>')
  .description('Create an editable project profile by copying a built-in or existing profile')
  .option('--from <profile>', 'Source profile ID or JSON path', 'game-prop')
  .option('--out <file>', 'Output file (default: ./walkcheck.profiles/<id>.json)')
  .option('--force', 'Replace the output file if it already exists')
  .action(async (id: string, options: { from: string; out?: string; force?: boolean }) => {
    try {
      const outputPath = await createProjectProfile(id, options.from, {
        ...(options.out ? { outputPath: options.out } : {}),
        ...(options.force !== undefined ? { force: options.force } : {}),
      });
      process.stdout.write(`Created project profile ${id}: ${outputPath}\n`);
      process.stdout.write(`Use it with: walkcheck check <scene.glb> --profile ${id}\n`);
    } catch (error) {
      reportLaunchError(error, false);
    }
  });

async function readAnswer(reader: AsyncIterator<string>, prompt: string): Promise<string> {
  process.stdout.write(prompt);
  try {
    const result = await reader.next();
    if (result.done) throw new Error('stdin closed');
    return result.value.trim();
  } catch {
    throw new AgentLaunchError('INVALID_ARGUMENT', 'Setup input ended before all settings were entered. No config file was written.');
  }
}

async function askText(reader: AsyncIterator<string>, label: string, fallback: string): Promise<string> {
  const answer = await readAnswer(reader, `${label} [${fallback}]: `);
  return answer || fallback;
}

async function askChoice<T extends string>(
  reader: AsyncIterator<string>,
  label: string,
  choices: readonly T[],
  fallback: T,
): Promise<T> {
  while (true) {
    const answer = (await readAnswer(reader, `${label} (${choices.join('/')}) [${fallback}]: `)).toLowerCase();
    if (!answer) return fallback;
    if (choices.includes(answer as T)) return answer as T;
    process.stderr.write(`Choose one of: ${choices.join(', ')}.\n`);
  }
}

async function askNumber(
  reader: AsyncIterator<string>,
  label: string,
  fallback: number,
  minimum: number,
  integer = false,
): Promise<number> {
  while (true) {
    const answer = await readAnswer(reader, `${label} [${fallback}]: `);
    if (!answer) return fallback;
    const parsed = Number(answer);
    if (Number.isFinite(parsed) && parsed >= minimum && (!integer || Number.isInteger(parsed))) return parsed;
    process.stderr.write(`Enter a finite ${integer ? 'whole ' : ''}number greater than or equal to ${minimum}.\n`);
  }
}

async function askTriangleWarning(
  reader: AsyncIterator<string>,
  fallback: number | undefined,
  maxTriangles: number,
): Promise<number | undefined> {
  while (true) {
    const answer = await readAnswer(reader, `Triangle warning threshold, or "none" [${fallback ?? 'none'}]: `);
    if (!answer) return fallback;
    if (/^(none|off)$/i.test(answer)) return undefined;
    const parsed = Number(answer);
    if (Number.isInteger(parsed) && parsed > 0 && parsed <= maxTriangles) return parsed;
    process.stderr.write(`Enter a positive whole number no greater than ${maxTriangles}, or "none".\n`);
  }
}

program
  .command('setup')
  .description('Create walkcheck.config.json with budgets and bounds for your project')
  .option('--profile <profile>', 'Base profile ID or JSON path; defaults to game-prop')
  .option('--out <file>', 'Config output path', './walkcheck.config.json')
  .option('--force', 'Replace the config file if it already exists')
  .action(async (options: { profile?: string; out: string; force?: boolean }) => {
    try {
      const outputPath = resolve(options.out);
      if (!options.force) {
        const exists = await access(outputPath).then(() => true, () => false);
        if (exists) throw new AgentLaunchError('INVALID_ARGUMENT', `The config already exists: ${outputPath}. Pass --force to replace it.`);
      }
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      const reader = rl[Symbol.asyncIterator]();
      try {
        const base = options.profile ?? await askText(reader, 'Base profile', 'game-prop');
        const loaded = await loadProfile(base);
        const defaults = loaded.profile;
        const maxTriangles = await askNumber(reader, 'Maximum triangles', defaults.budgets.maxTriangles, Number.MIN_VALUE, true);
        const warningFallback = defaults.budgets.maxTrianglesWarn !== undefined && defaults.budgets.maxTrianglesWarn <= maxTriangles
          ? defaults.budgets.maxTrianglesWarn
          : undefined;
        const maxTrianglesWarn = await askTriangleWarning(reader, warningFallback, maxTriangles);
        const maxDrawCalls = await askNumber(reader, 'Maximum draw calls', defaults.budgets.maxDrawCalls, Number.MIN_VALUE, true);
        const maxVramMB = await askNumber(reader, 'Estimated VRAM limit (MiB)', defaults.budgets.maxVramMB, Number.MIN_VALUE);
        const maxTextureSize = await askNumber(reader, 'Maximum texture dimension (pixels)', defaults.budgets.maxTextureSize, Number.MIN_VALUE, true);
        const vramMode = await askChoice(reader, 'Texture memory estimate', ['compressed-engine', 'raw-rgba8'] as const, defaults.budgets.vramMode ?? 'raw-rgba8');
        const compressionFallback = defaults.budgets.vramMode === 'compressed-engine'
          ? defaults.budgets.textureCompressionRatio ?? 4
          : 4;
        const textureCompressionRatio = vramMode === 'raw-rgba8'
          ? 1
          : await askNumber(reader, 'Texture compression estimate ratio', compressionFallback, 1);
        const maxX = await askNumber(reader, 'Maximum X size (meters)', defaults.boundsMeters.maxX, 0);
        const maxY = await askNumber(reader, 'Maximum Y size (meters)', defaults.boundsMeters.maxY, 0);
        const maxZ = await askNumber(reader, 'Maximum Z size (meters)', defaults.boundsMeters.maxZ, 0);
        const maxPivotOffsetMeters = await askNumber(reader, 'Maximum pivot offset (meters)', defaults.boundsMeters.maxPivotOffsetMeters, 0);
        const maxGroundOffsetMeters = await askNumber(reader, 'Maximum ground offset (meters)', defaults.boundsMeters.maxGroundOffsetMeters, 0);
        const minLargestDimensionMeters = await askNumber(reader, 'Minimum model size (meters)', defaults.boundsMeters.minLargestDimensionMeters, 0);
        const budgets = {
          maxTriangles,
          ...(maxTrianglesWarn === undefined ? {} : { maxTrianglesWarn }),
          maxDrawCalls,
          maxVramMB,
          maxTextureSize,
          vramMode,
          textureCompressionRatio,
        } as const;
        const rawConfig = parseProjectConfig({
          extends: base,
          budgets,
          boundsMeters: { maxX, maxY, maxZ, maxPivotOffsetMeters, maxGroundOffsetMeters, minLargestDimensionMeters },
        });
        applyConfigToProfile(defaults, rawConfig);
        await mkdir(dirname(outputPath), { recursive: true });
        await writeFile(outputPath, `${JSON.stringify(rawConfig, null, 2)}\n`, options.force ? 'utf8' : { encoding: 'utf8', flag: 'wx' });
        process.stdout.write(`Created project config: ${outputPath}\n`);
        process.stdout.write(`Profile: ${defaults.id}; triangles ${defaults.budgets.maxTriangles}; draw calls ${defaults.budgets.maxDrawCalls}; VRAM ${defaults.budgets.maxVramMB} MiB; texture ${defaults.budgets.maxTextureSize}px; texture estimate ${vramMode}${vramMode === 'compressed-engine' ? ` (${textureCompressionRatio}:1)` : ''}\n`);
        process.stdout.write(`Run: walkcheck check <scene.glb> --config ${outputPath}\n`);
      } finally {
        rl.close();
      }
    } catch (error) {
      reportLaunchError(error, false);
    }
  });

program
  .command('config')
  .description('Show the effective settings loaded from the project config and selected profile')
  .option('--config <file>', 'Project config path (default: ./walkcheck.config.json)')
  .option('--profile <profile>', 'Override the profile selected by config')
  .action(async (options: { config?: string; profile?: string }) => {
    try {
      const config = await loadProjectConfig(options.config);
      const profileInput = options.profile ?? config?.extends ?? DEFAULT_PROFILE;
      const loaded = await loadProfile(profileInput);
      applyConfigToProfile(loaded.profile, config);
      process.stdout.write(`${JSON.stringify({
        config: config ?? null,
        effectiveProfile: {
          id: loaded.profile.id,
          name: loaded.profile.name,
          checks: loaded.profile.checks,
          budgets: loaded.profile.budgets,
          boundsMeters: loaded.profile.boundsMeters,
        },
      }, null, 2)}\n`);
    } catch (error) {
      reportLaunchError(error, true);
    }
  });

program
  .command('skill')
  .description('Print the agent SKILL.md contract and repair vocabulary')
  .action(async () => {
    try {
      const [{ readFile }, { fileURLToPath }] = await Promise.all([import('node:fs/promises'), import('node:url')]);
      process.stdout.write(await readFile(fileURLToPath(new URL('../SKILL.md', import.meta.url)), 'utf8'));
    } catch (error) {
      process.stderr.write(`walkcheck skill: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 2;
    }
  });

program
  .command('mcp')
  .description('Start the local Walkcheck MCP server over stdio')
  .action(async () => {
    try {
      const { startMcpServer } = await import('./mcp.js');
      await startMcpServer();
    } catch (error) {
      process.stderr.write(`walkcheck mcp: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 2;
    }
  });

program
  .command('serve <directory>')
  .description('Start the local report viewer on localhost:4173')
  .option('--scene <file>', 'Serve the source .glb or .gltf next to the report and open it in the viewer')
  .option('--max-input-mib <MiB>', `Maximum combined scene and resource size (1-${MAX_CONFIGURED_INPUT_MIB} MiB)`, String(DEFAULT_MAX_INPUT_MIB))
  .option('--no-open', 'Do not open the browser automatically')
  .action(async (directory: string, options: { scene?: string; open?: boolean; maxInputMib: string }) => {
    try {
      const maxInputMiB = validMaxInputMiB(options.maxInputMib);
      const { serveOutput } = await import('./serve.js');
      await serveOutput(directory, options.scene, { openBrowser: options.open !== false, maxInputMiB });
    } catch (error) {
      process.stderr.write(`walkcheck serve: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 2;
    }
  });

try {
  await program.parseAsync(process.argv);
} catch (error) {
  if (!(error instanceof CommanderError)) throw error;
  if (error.code === 'commander.helpDisplayed' || error.code === 'commander.version') {
    process.exitCode = 0;
  } else {
    if (process.argv.includes('--json')) {
      process.stdout.write(`${JSON.stringify({ error: { code: 'INVALID_ARGUMENT', message: error.message } })}\n`);
    }
    process.exitCode = 2;
  }
}
