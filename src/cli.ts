#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Command } from 'commander';
import { analyzeSceneFile, DEFAULT_MAX_INPUT_MIB, MAX_CONFIGURED_INPUT_MIB } from './analysis.js';
import {
  AgentLaunchError,
  agentErrorPayload,
  classifyLaunchError,
  compactAgentReport,
  DEFAULT_AGENT_MAX_FINDINGS,
  exitCodeForReport,
  launchErrorFromReport,
} from './agent-report.js';
import { listBuiltinProfileSummaries } from './profile.js';
import { makeMarkdownRepairReport } from './report-package.js';
import { generateReportHtml } from './report-html.js';
import { serveOutput } from './serve.js';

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

program
  .command('check <scene>')
  .description('Check a scene and optionally emit compact JSON for an agent')
  .option('-p, --profile <profile>', 'Built-in profile or a JSON profile path', 'smogport-slot-50x50')
  .option('--out <directory>', 'Directory for report.json, report.md and report.html', './output')
  .option('--max-input-mib <MiB>', `Maximum combined scene and resource size (1-${MAX_CONFIGURED_INPUT_MIB} MiB)`, String(DEFAULT_MAX_INPUT_MIB))
  .option('--json', 'Print only one valid JSON document to stdout; logs go to stderr')
  .option('--no-html', 'Do not generate report.html')
  .option('--max-findings <N>', 'Maximum findings in the JSON report (default 25 with --json)')
  .option('--strict', 'Exit 1 on WARN as well as REJECT')
  .option('--fail-on-warn', 'Same as --strict')
  .action(async (scene: string, options: {
    profile: string;
    out?: string;
    maxInputMib: string;
    json?: boolean;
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
      const report = await analyzeSceneFile(scene, options.profile, { maxInputMiB });
      const launchError = launchErrorFromReport(report);
      if (launchError) throw launchError;

      const exitCode = exitCodeForReport(report, failOnWarn);
      const outputReport = maxFindings !== undefined
        ? compactAgentReport(report, maxFindings)
        : report;
      const output = `${JSON.stringify(outputReport, null, 2)}\n`;
      const outputDirectory = resolve(options.out ?? './output');
      await mkdir(outputDirectory, { recursive: true });
      await writeFile(resolve(outputDirectory, 'report.json'), output, 'utf8');
      await writeFile(resolve(outputDirectory, 'report.md'), makeMarkdownRepairReport(outputReport as unknown as Record<string, unknown>), 'utf8');
      if (options.html !== false) {
        const html = await generateReportHtml(report);
        await writeFile(resolve(outputDirectory, 'report.html'), html, 'utf8');
      }
      process.stdout.write(output);
      process.stderr.write(`Saved report.json${options.html !== false ? ', report.md, and report.html' : ' and report.md'} to ${outputDirectory}\n`);
      process.exitCode = exitCode;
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
        process.stdout.write(`${profile.id} — ${profile.name} (${profile.assetType})\n`);
        process.stdout.write(`  bounds X/Y/Z: ${profile.boundsMeters.maxX}/${profile.boundsMeters.maxY}/${profile.boundsMeters.maxZ} m; VRAM ${profile.budgets.maxVramMB} MiB; triangles ${profile.budgets.maxTriangles}\n`);
        process.stdout.write(`  tags: ${profile.requiredNodes.map((rule) => `${rule.prefix}>=${rule.min}${rule.mustBeReachable ? ' reachable' : ''}`).join(', ') || 'none'}; exclude: ${profile.naming.excludeNodePrefixes.join(', ') || 'none'}\n`);
      }
    } catch (error) {
      reportLaunchError(error, options.json === true);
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
      await serveOutput(directory, options.scene, { openBrowser: options.open !== false, maxInputMiB });
    } catch (error) {
      process.stderr.write(`gatekeeper serve: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 2;
    }
  });

await program.parseAsync(process.argv);
