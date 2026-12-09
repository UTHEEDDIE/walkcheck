import { writeFile } from 'node:fs/promises';
import { basename, dirname, extname, resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { analyzeSceneFile } from './analysis.js';
import { applyConfigToReport, loadProjectConfig } from './config.js';
import {
  agentErrorPayload,
  classifyLaunchError,
  compactAgentReport,
  DEFAULT_AGENT_MAX_FINDINGS,
  exitCodeForReport,
  launchErrorFromReport,
} from './agent-report.js';
import { inspectSceneNodes, type InspectedScene } from './inspect.js';
import { DEFAULT_PROFILE, listProfileSummaries, type ProfileSummary } from './profile.js';
import { generateReportHtml } from './report-html.js';
import { sanitizeForAgent } from './sanitize.js';
import type { CompactAnalysisReport } from './types.js';

const CheckSceneInput = z.object({
  filePath: z.string().min(1).describe('Absolute or relative path to a .glb or .gltf scene'),
  profile: z.string().optional().describe(`Built-in or project profile ID, for example ${DEFAULT_PROFILE}; defaults to ${DEFAULT_PROFILE}`),
  customProfilePath: z.string().optional().describe('Path to a custom JSON profile; takes precedence over profile'),
  maxFindings: z.number().int().min(1).optional().describe('Maximum findings, default 25'),
  writeHtmlReport: z.boolean().optional().describe('Write a full HTML report next to the scene; default false'),
});
const InspectSceneInput = z.object({
  filePath: z.string().min(1).describe('Absolute or relative path to a .glb or .gltf scene'),
  maxNodes: z.number().int().min(1).optional().describe('Maximum mesh nodes to return, default 200'),
});
const EmptyInput = z.object({});

function jsonSchema2020(schema: z.ZodType): Record<string, unknown> {
  return z.toJSONSchema(schema, { target: 'draft-2020-12' }) as Record<string, unknown>;
}

export interface CheckSceneParams {
  filePath: string;
  profile?: string | undefined;
  customProfilePath?: string | undefined;
  maxFindings?: number | undefined;
  writeHtmlReport?: boolean | undefined;
}

export interface CheckSceneResult {
  exitCode: 0 | 1 | 2;
  report?: CompactAnalysisReport;
  error?: { code: string; message: string };
  htmlReportPath?: string;
}

export async function runCheckSceneTool(params: CheckSceneParams): Promise<CheckSceneResult> {
  try {
    const config = await loadProjectConfig();
    const profileInput = params.customProfilePath ?? params.profile ?? config?.extends ?? DEFAULT_PROFILE;
    const report = applyConfigToReport(await analyzeSceneFile(params.filePath, profileInput, { config }), config);
    const launchError = launchErrorFromReport(report);
    if (launchError) return { exitCode: 2, error: agentErrorPayload(launchError).error };
    const exitCode = exitCodeForReport(report);
    const maxFindings = Math.max(1, Math.floor(params.maxFindings ?? DEFAULT_AGENT_MAX_FINDINGS));
    const compact = compactAgentReport(report, maxFindings);
    let htmlReportPath: string | undefined;
    if (params.writeHtmlReport) {
      const absolute = resolve(params.filePath);
      const extension = extname(absolute);
      htmlReportPath = resolve(dirname(absolute), `${basename(absolute, extension)}.walkcheck.html`);
      await writeFile(htmlReportPath, await generateReportHtml(report), 'utf8');
    }
    return { exitCode, report: compact, ...(htmlReportPath ? { htmlReportPath } : {}) };
  } catch (error) {
    return { exitCode: 2, error: agentErrorPayload(classifyLaunchError(error)).error };
  }
}

export async function runListProfilesTool(): Promise<ProfileSummary[]> {
  return listProfileSummaries();
}

export async function runInspectSceneNodesTool(filePath: string, maxNodes = 200): Promise<InspectedScene> {
  return inspectSceneNodes(filePath, maxNodes);
}

function toolResult(value: unknown, isError = false) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(sanitizeForAgent(value)) }],
    ...(isError ? { isError: true } : {}),
  };
}

export function createMcpServer(): McpServer {
  const server = new McpServer({ name: 'walkcheck', version: '0.1.0' });

  server.registerTool('list_profiles', {
    title: 'List Walkcheck profiles',
    description: 'List built-in and project policy profiles with exact IDs, bounds, budgets, agent settings, required node tags and walkability naming prefixes.',
    annotations: { readOnlyHint: true },
  }, async () => {
    try {
      return toolResult(await runListProfilesTool());
    } catch (error) {
      return toolResult(agentErrorPayload(classifyLaunchError(error)), true);
    }
  });

  server.registerTool('check_scene', {
    title: 'Check a glTF scene',
    description: 'Run real glTF validation, metrics, L3/L4 walkability and return a compact agent report without walkableMesh arrays. Use exitCode 1 to detect REJECT.',
    inputSchema: CheckSceneInput,
    annotations: { readOnlyHint: false },
  }, async (args) => {
    const result = await runCheckSceneTool(args);
    return toolResult(result, result.exitCode === 2);
  });

  server.registerTool('inspect_scene_nodes', {
    title: 'Inspect scene node tree',
    description: 'Read node names, world sizes, materials, triangle/instance counts and SPAWN_/ZONE_/CONNECTOR_/DECOR_ tags without building a navmesh or HTML report.',
    inputSchema: InspectSceneInput,
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      return toolResult(await runInspectSceneNodesTool(args.filePath, args.maxNodes ?? 200));
    } catch (error) {
      return toolResult(agentErrorPayload(classifyLaunchError(error)), true);
    }
  });

  // The SDK's high-level registerTool still converts Zod to draft-07 by
  // default. MCP SEP-1613 moved the default dialect to JSON Schema 2020-12, so
  // advertise the same valid schemas explicitly while keeping SDK-side input
  // validation from the Zod objects above.
  server.server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: [
      {
        name: 'list_profiles',
        title: 'List Walkcheck profiles',
        description: 'List built-in and project policy profiles with exact IDs, bounds, budgets, agent settings, required node tags and walkability naming prefixes.',
        inputSchema: jsonSchema2020(EmptyInput),
        annotations: { readOnlyHint: true },
      },
      {
        name: 'check_scene',
        title: 'Check a glTF scene',
        description: 'Run real glTF validation, metrics, L3/L4 walkability and return a compact agent report without walkableMesh arrays. Use exitCode 1 to detect REJECT.',
        inputSchema: jsonSchema2020(CheckSceneInput),
        annotations: { readOnlyHint: false },
      },
      {
        name: 'inspect_scene_nodes',
        title: 'Inspect scene node tree',
        description: 'Read node names, world sizes, materials, triangle/instance counts and SPAWN_/ZONE_/CONNECTOR_/DECOR_ tags without building a navmesh or HTML report.',
        inputSchema: jsonSchema2020(InspectSceneInput),
        annotations: { readOnlyHint: true },
      },
    ],
  }));

  return server;
}

export async function startMcpServer(): Promise<void> {
  const server = createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write('walkcheck MCP server listening on stdio\n');
}
