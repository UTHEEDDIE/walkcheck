#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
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
import { applyConfigToReport, loadProjectConfig } from './config.js';
import { DEFAULT_MAX_INPUT_MIB, MAX_CONFIGURED_INPUT_MIB } from './limits.js';
import { DEFAULT_PROFILE, listBuiltinProfileSummaries } from './profile.js';

const program = new Command();
const VERSION = '0.1.0';

function reportLaunchError(error: unknown, json: boolean): void {
  const launch = classifyLaunchError(error);
  if (json) {
    process.stdout.write(`${JSON.stringify(agentErrorPayload(launch))}\n`);
  } else {
    process.stderr.write(`gatekeeper: ${launch.message}\n`);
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

program
  .name('gatekeeper')
  .description('Local validator for game-ready glTF scenes, with a compact agent mode')
  .version(VERSION);
// Subcommands inherit the override callback at creation time; set it before
// registering them so missing-argument and unknown-option errors are handled
// by the launch-error contract instead of Commander's default exit(1).
program.exitOverride();

program
  .command('check <scene>')
  .description('Check a scene and optionally emit compact JSON for an agent')
  .option('-p, --profile <profile>', `Built-in profile or a JSON profile path (default: ${DEFAULT_PROFILE})`)
  .option('--config <file>', 'Project config (default: ./gatekeeper.config.json when present)')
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
      const config = await loadProjectConfig(options.config);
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
  .option('-p, --profile <profile>', `Built-in profile or a JSON profile path (default: ${DEFAULT_PROFILE})`)
  .option('--config <file>', 'Project config (default: ./gatekeeper.config.json when present)')
  .option('--out <file>', 'Output .glb path (required; the input is never modified)')
  .option('--json', 'Print the post-fix report JSON')
  .action(async (scene: string, options: { profile?: string; config?: string; out?: string; json?: boolean }) => {
    try {
      if (!options.out || !options.out.toLowerCase().endsWith('.glb')) throw new AgentLaunchError('INVALID_ARGUMENT', 'gatekeeper fix requires --out <file.glb>.');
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
  .command('diff <before> <after>')
  .description('Compare two Gatekeeper JSON reports: FIXED, REMAINING and NEW regressions')
  .option('--json', 'Print a machine-readable diff')
  .action(async (beforePath: string, afterPath: string, options: { json?: boolean }) => {
    try {
      const { readFile } = await import('node:fs/promises');
      const before = JSON.parse(await readFile(resolve(beforePath), 'utf8')) as { findings?: Array<{ ruleId: string; severity?: string; position?: unknown; targets?: unknown }>; findingsTruncated?: boolean };
      const after = JSON.parse(await readFile(resolve(afterPath), 'utf8')) as { findings?: Array<{ ruleId: string; severity?: string; position?: unknown; targets?: unknown }>; findingsTruncated?: boolean };
      const truncated = { before: before.findingsTruncated === true, after: after.findingsTruncated === true };
      if (truncated.before || truncated.after) process.stderr.write('gatekeeper diff: warning: one or both reports are truncated; use a full report.json for a complete diff.\n');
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
  .description('List built-in profiles, budgets and scene naming rules')
  .option('--json', 'Print a JSON array of profile summaries')
  .action(async (options: { json?: boolean }) => {
    try {
      const profiles = await listBuiltinProfileSummaries();
      if (options.json) {
        process.stdout.write(`${JSON.stringify(profiles, null, 2)}\n`);
        return;
      }
      for (const profile of profiles) {
        process.stdout.write(`${profile.id} — ${profile.name} (${profile.assetType}, ${profile.scope})\n`);
        process.stdout.write(`  layers: ${profile.enabledLayers.join('/')}; use: ${profile.useCase}\n`);
        process.stdout.write(`  bounds: ${profile.boundsRangeMeters.min}-${profile.boundsRangeMeters.max} m; VRAM ${profile.budgets.maxVramMB} MiB (${profile.vramMode}); triangles ${profile.budgets.maxTriangles}\n`);
        process.stdout.write(`  tags: ${profile.requiredNodes.map((rule) => `${rule.prefix}>=${rule.min}${rule.mustBeReachable ? ' reachable' : ''}`).join(', ') || 'none'}; exclude: ${profile.naming.excludeNodePrefixes.join(', ') || 'none'}\n`);
      }
    } catch (error) {
      reportLaunchError(error, options.json === true);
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
      process.stderr.write(`gatekeeper skill: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 2;
    }
  });

program
  .command('mcp')
  .description('Start the local Gatekeeper MCP server over stdio')
  .action(async () => {
    try {
      const { startMcpServer } = await import('./mcp.js');
      await startMcpServer();
    } catch (error) {
      process.stderr.write(`gatekeeper mcp: ${error instanceof Error ? error.message : String(error)}\n`);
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
      process.stderr.write(`gatekeeper serve: ${error instanceof Error ? error.message : String(error)}\n`);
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
