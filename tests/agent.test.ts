import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Accessor, Document, NodeIO } from '@gltf-transform/core';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it } from 'vitest';
import { createMcpServer, runCheckSceneTool, runInspectSceneNodesTool, runListProfilesTool } from '../src/mcp.js';
import { loadProfile } from '../src/profile.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const cli = join(root, 'src', 'cli.ts');
const memoryShim = join(root, 'tests', 'memory-shim.mjs');

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runCli(args: string[], options: { cwd?: string; input?: string } = {}): CliResult {
  const result = spawnSync(process.execPath, ['--import', pathToFileURL(memoryShim).href, '--import', import.meta.resolve('tsx'), cli, ...args], {
    cwd: options.cwd ?? root,
    input: options.input,
    encoding: 'utf8',
    timeout: 120_000,
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

async function makeTexturedScene(): Promise<Uint8Array> {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l9v0GQAAAABJRU5ErkJggg==', 'base64');
  const document = new Document();
  const buffer = document.createBuffer('scene-buffer');
  const position = document.createAccessor('positions', buffer)
    .setType(Accessor.Type.VEC3)
    .setArray(new Float32Array([-0.5, 0, -0.5, 0.5, 0, -0.5, -0.5, 0, 0.5]));
  const indices = document.createAccessor('indices', buffer)
    .setType(Accessor.Type.SCALAR)
    .setArray(new Uint16Array([0, 2, 1]));
  const uv = document.createAccessor('uv', buffer)
    .setType(Accessor.Type.VEC2)
    .setArray(new Float32Array([0, 0, 1, 0, 0, 1]));
  const texture = document.createTexture('hero-texture').setImage(png).setMimeType('image/png');
  const material = document.createMaterial('hero-material').setBaseColorTexture(texture);
  const primitive = document.createPrimitive()
    .setAttribute('POSITION', position)
    .setAttribute('TEXCOORD_0', uv)
    .setIndices(indices)
    .setMaterial(material);
  const mesh = document.createMesh('mesh').addPrimitive(primitive);
  const scene = document.createScene('scene');
  const pivot = document.createNode('PIVOT_ROOT');
  pivot.addChild(document.createNode('STRUCTURE_mesh').setMesh(mesh));
  scene.addChild(pivot);
  document.getRoot().setDefaultScene(scene);
  return new NodeIO().writeBinary(document);
}

async function makeMultiPrimitiveScene(): Promise<Uint8Array> {
  const document = new Document();
  const buffer = document.createBuffer('scene-buffer');
  const position = document.createAccessor('positions', buffer)
    .setType(Accessor.Type.VEC3)
    .setArray(new Float32Array([-0.5, 0, -0.5, 0.5, 0, -0.5, -0.5, 0, 0.5]));
  const indices = document.createAccessor('indices', buffer)
    .setType(Accessor.Type.SCALAR)
    .setArray(new Uint16Array([0, 2, 1]));
  const materialA = document.createMaterial('mat-a');
  const materialB = document.createMaterial('mat-b');
  const mesh = document.createMesh('multi')
    .addPrimitive(document.createPrimitive().setAttribute('POSITION', position).setIndices(indices).setMaterial(materialA))
    .addPrimitive(document.createPrimitive().setAttribute('POSITION', position).setIndices(indices).setMaterial(materialB));
  const scene = document.createScene('scene');
  const pivot = document.createNode('PIVOT_ROOT');
  pivot.addChild(document.createNode('STRUCTURE_mesh').setMesh(mesh));
  scene.addChild(pivot);
  document.getRoot().setDefaultScene(scene);
  return new NodeIO().writeBinary(document);
}

describe('agent-facing Walkcheck contract', () => {
  it('uses one-check budget overrides in the returned and persisted reports', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-cli-budget-'));
    try {
      const scene = join(directory, 'multi.glb');
      const out = join(directory, 'out');
      writeFileSync(scene, await makeMultiPrimitiveScene());
      const result = runCli([
        'check', scene, '--profile', 'game-prop', '--max-triangles', '1',
        '--max-draw-calls', '1', '--max-vram-mb', '2.5', '--max-texture-size', '8',
        '--json', '--no-html', '--out', out,
      ], { cwd: directory });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      const returned = JSON.parse(result.stdout) as { profileBudgets: { maxTriangles: number; maxDrawCalls: number; maxVramMB: number; maxTextureSize: number }; findings: Array<{ ruleId: string; limit: number }> };
      const persistedText = readFileSync(join(out, 'report.json'), 'utf8');
      const persisted = JSON.parse(persistedText) as typeof returned;
      expect(returned.profileBudgets).toMatchObject({ maxTriangles: 1, maxDrawCalls: 1, maxVramMB: 2.5, maxTextureSize: 8 });
      expect(returned.findings.some((finding) => finding.ruleId === 'L1_DRAW_CALL_BUDGET' && finding.limit === 1)).toBe(true);
      expect(returned.findings.some((finding) => finding.ruleId === 'L1_TRIANGLE_BUDGET' && finding.limit === 1)).toBe(true);
      expect(persisted).toEqual(returned);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('creates a project profile, lists it, and selects it by ID', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-project-profile-'));
    try {
      const scene = join(directory, 'scene.glb');
      writeFileSync(scene, await makeMultiPrimitiveScene());
      const created = runCli(['profile', 'create', 'my-prop', '--from', 'game-prop'], { cwd: directory });
      expect(created.status, `${created.stdout}\n${created.stderr}`).toBe(0);
      expect(readFileSync(join(directory, 'walkcheck.profiles', 'my-prop.json'), 'utf8')).toContain('"id": "my-prop"');

      const listed = runCli(['profiles', '--json'], { cwd: directory });
      expect(listed.status, `${listed.stdout}\n${listed.stderr}`).toBe(0);
      expect((JSON.parse(listed.stdout) as Array<{ id: string; source: string }>).some((item) => item.id === 'my-prop' && item.source === 'project')).toBe(true);

      const checked = runCli(['check', scene, '--profile', 'my-prop', '--json', '--no-html', '--out', join(directory, 'out')], { cwd: directory });
      expect(checked.status, `${checked.stdout}\n${checked.stderr}`).toBe(0);
      expect((JSON.parse(checked.stdout) as { profile: string }).profile).toBe('my-prop');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('uses the compressed default ratio when setup switches a raw profile', () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-setup-ratio-'));
    try {
      const configPath = join(directory, 'walkcheck.config.json');
      const setup = runCli(['setup', '--profile', 'web-commerce', '--out', configPath], {
        cwd: directory,
        input: `${'\n'.repeat(5)}compressed-engine\n${'\n'.repeat(7)}`,
      });
      expect(setup.status, `${setup.stdout}\n${setup.stderr}`).toBe(0);
      const saved = JSON.parse(readFileSync(configPath, 'utf8')) as { budgets: { vramMode: string; textureCompressionRatio: number } };
      expect(saved.budgets.vramMode).toBe('compressed-engine');
      expect(saved.budgets.textureCompressionRatio).toBe(4);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('creates a project config interactively and shows the effective values', () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-setup-'));
    try {
      const configPath = join(directory, 'walkcheck.config.json');
      const setup = runCli(['setup', '--out', configPath], { cwd: directory, input: '\n'.repeat(14) });
      expect(setup.status, `${setup.stdout}\n${setup.stderr}`).toBe(0);
      const saved = JSON.parse(readFileSync(configPath, 'utf8')) as { extends: string; budgets: { maxTriangles: number } };
      expect(saved.extends).toBe('game-prop');
      expect(saved.budgets.maxTriangles).toBe(50000);

      const shown = runCli(['config', '--config', configPath], { cwd: directory });
      expect(shown.status).toBe(0);
      expect((JSON.parse(shown.stdout) as { effectiveProfile: { budgets: { maxTriangles: number } } }).effectiveProfile.budgets.maxTriangles).toBe(50000);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('handles a zero-byte scene and empty config with explicit exits and persisted evidence', () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-empty-edge-'));
    try {
      const scene = join(directory, 'empty.glb');
      const emptyConfig = join(directory, 'walkcheck.config.json');
      const sceneOut = join(directory, 'empty-report');
      writeFileSync(scene, Buffer.alloc(0));
      const emptyScene = runCli(['check', scene, '--profile', 'game-prop', '--json', '--no-html', '--out', sceneOut], { cwd: directory });
      expect(emptyScene.status, `${emptyScene.stdout}\n${emptyScene.stderr}`).toBe(1);
      const sceneReport = JSON.parse(readFileSync(join(sceneOut, 'report.json'), 'utf8')) as { stoppedAt?: string; findings: Array<{ ruleId: string }> };
      expect(sceneReport.stoppedAt).toBe('L0');
      expect(sceneReport.findings[0]?.ruleId).toBe('L0_GLB_INVALID_HEADER');

      writeFileSync(emptyConfig, '');
      const badConfig = runCli(['check', scene, '--config', emptyConfig, '--json', '--no-html', '--out', join(directory, 'must-not-exist')], { cwd: directory });
      expect(badConfig.status, `${badConfig.stdout}\n${badConfig.stderr}`).toBe(2);
      expect(JSON.parse(badConfig.stdout)).toMatchObject({ error: { code: 'INVALID_ARGUMENT', message: expect.stringContaining('not valid JSON') } });
      expect(() => readFileSync(join(directory, 'must-not-exist', 'report.json'))).toThrow();

      rmSync(emptyConfig);
      const zeroLimit = runCli(['check', scene, '--max-triangles', '0', '--json', '--no-html'], { cwd: directory });
      expect(zeroLimit.status, `${zeroLimit.stdout}\n${zeroLimit.stderr}`).toBe(2);
      expect(JSON.parse(zeroLimit.stdout)).toMatchObject({ error: { code: 'INVALID_ARGUMENT' } });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('advertises JSON Schema 2020-12 on the MCP tools/list contract', async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer();
    await server.connect(serverTransport);
    const client = new Client({ name: 'walkcheck-test', version: '1.0.0' });
    await client.connect(clientTransport);
    try {
      const { tools } = await client.listTools();
      expect(tools.map((tool) => tool.name).sort()).toEqual(['check_scene', 'inspect_scene_nodes', 'list_profiles']);
      for (const tool of tools) {
        expect(tool.inputSchema).toMatchObject({
          $schema: 'https://json-schema.org/draft/2020-12/schema',
          type: 'object',
        });
      }
      expect(tools.find((tool) => tool.name === 'check_scene')?.inputSchema.required).toEqual(['filePath']);
    } finally {
      await client.close();
      await server.close();
    }
  }, 30_000);

  it('prints only valid compact JSON and returns exit 0 for PASS', () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-pass-'));
    try {
      const result = runCli([
        'check', 'test_models/02_room-clear-door.glb', '--profile', 'indie-interior',
        '--json', '--no-html', '--out', directory,
      ]);
      expect(result.status).toBe(0);
      expect(result.stderr).toContain('Saved report.json');
      const report = JSON.parse(result.stdout) as Record<string, unknown>;
      expect(report.verdict).toBe('PASS');
      expect(result.stdout).not.toContain('walkableMesh');
      expect(Array.isArray(report.findings)).toBe(true);
      expect(report.findingsTruncated).toBe(false);
      const fileReport = JSON.parse(readFileSync(join(directory, 'report.json'), 'utf8')) as Record<string, unknown>;
      expect(fileReport).toEqual(report);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('returns exit 2 and a JSON launch error for a missing required argument', () => {
    const result = runCli(['check', '--json']);
    expect(result.status).toBe(2);
    expect(result.stdout.trim()).not.toBe('');
    const payload = JSON.parse(result.stdout) as { error?: { code?: string; message?: string } };
    expect(payload.error?.code).toBe('INVALID_ARGUMENT');
    expect(payload.error?.message).toContain('missing required argument');
    expect(result.stderr).toContain('missing required argument');
  }, 120_000);

  it('returns exit 1, truncates findings and keeps actionable targets on REJECT', () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-reject-'));
    try {
      const result = runCli([
        'check', 'test_models/03_room-tight-door.glb', '--profile', 'indie-interior',
        '--json', '--no-html', '--max-findings', '2', '--out', directory,
      ]);
      expect(result.status).toBe(1);
      const report = JSON.parse(result.stdout) as {
        verdict: string;
        findings: Array<{ ruleId: string; severity: string; position?: number[]; targets?: { nodeNames?: string[] } }>;
        totalFindings: number;
        findingsTruncated: boolean;
      };
      expect(report.verdict).toBe('REJECT');
      expect(report.findings).toHaveLength(2);
      expect(report.totalFindings).toBeGreaterThan(2);
      expect(report.findingsTruncated).toBe(true);
      expect(report.findings.every((finding) => finding.severity === 'ERROR')).toBe(true);
      expect(report.findings.some((finding) => finding.targets?.nodeNames?.includes('ZONE_back'))).toBe(true);
      expect(result.stdout).not.toContain('walkableMesh');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('fills textureNames when a texture exceeds the profile limit', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-texture-'));
    try {
      const scene = join(directory, 'textured.glb');
      writeFileSync(scene, await makeTexturedScene());
      const baseProfile = JSON.parse(readFileSync(join(root, 'policy-profiles', 'game-prop.json'), 'utf8')) as {
        id: string;
        name: string;
        budgets: Record<string, number>;
      };
      baseProfile.id = 'texture-limit';
      baseProfile.name = 'Texture limit';
      baseProfile.budgets.maxTextureSize = 0.5;
      const profile = join(directory, 'profile.json');
      writeFileSync(profile, JSON.stringify(baseProfile));
      const result = runCli([
        'check', scene, '--profile', profile, '--json', '--no-html', '--out', join(directory, 'out'),
      ]);
      expect(result.status).toBe(1);
      const report = JSON.parse(result.stdout) as {
        findings: Array<{ ruleId: string; targets?: { textureNames?: string[] } }>;
      };
      const finding = report.findings.find((item) => item.ruleId === 'L1_TEXTURE_SIZE');
      expect(finding).toBeDefined();
      expect(finding?.targets?.textureNames?.[0]).toContain('hero-texture');
      expect(finding?.targets?.textureNames?.[0]).toContain('1x1');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('fills draw-call targets when the budget is exceeded', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-draw-'));
    try {
      const scene = join(directory, 'multi.glb');
      writeFileSync(scene, await makeMultiPrimitiveScene());
      const baseProfile = JSON.parse(readFileSync(join(root, 'policy-profiles', 'game-prop.json'), 'utf8')) as {
        id: string;
        name: string;
        budgets: Record<string, number>;
      };
      baseProfile.id = 'draw-limit';
      baseProfile.name = 'Draw limit';
      baseProfile.budgets.maxDrawCalls = 1;
      const profile = join(directory, 'profile.json');
      writeFileSync(profile, JSON.stringify(baseProfile));
      const result = runCli([
        'check', scene, '--profile', profile, '--json', '--no-html', '--out', join(directory, 'out'),
      ]);
      expect(result.status).toBe(1);
      const report = JSON.parse(result.stdout) as {
        findings: Array<{ ruleId: string; targets?: { nodeNames?: string[]; materialNames?: string[] } }>;
      };
      const finding = report.findings.find((item) => item.ruleId === 'L1_DRAW_CALL_BUDGET');
      expect(finding).toBeDefined();
      expect(finding?.targets?.nodeNames?.[0]).toContain('STRUCTURE_mesh');
      expect(finding?.targets?.materialNames).toEqual(expect.arrayContaining(['mat-a', 'mat-b']));
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('returns exit 1 for WARN under --strict', () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-strict-'));
    try {
      const result = runCli([
        'check', 'test_models/09_room-small-mesh.glb', '--profile', 'indie-interior',
        '--json', '--no-html', '--strict', '--out', directory,
      ]);
      expect(result.status).toBe(1);
      const report = JSON.parse(result.stdout) as { verdict: string };
      expect(report.verdict).toBe('WARN');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('returns structured JSON and exit 2 for an unreadable input', () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-error-'));
    try {
      const result = runCli([
        'check', join(directory, 'missing.glb'), '--profile', 'playable-interior',
        '--json', '--no-html', '--out', join(directory, 'out'),
      ]);
      expect(result.status).toBe(2);
      const payload = JSON.parse(result.stdout) as { error: { code: string; message: string } };
      expect(payload.error.code).toBe('INPUT_UNREADABLE');
      expect(payload.error.message.length).toBeGreaterThan(0);
      expect(result.stderr).toBe('');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);

  it('runs the MCP check_scene handler directly without render meshes', async () => {
    const result = await runCheckSceneTool({
      filePath: 'test_models/02_room-clear-door.glb',
      profile: 'indie-interior',
      maxFindings: 5,
    });
    expect(result.exitCode).toBe(0);
    expect(result.error).toBeUndefined();
    expect(result.report?.verdict).toBe('PASS');
    expect(result.report?.findings.length).toBeLessThanOrEqual(5);
    expect(JSON.stringify(result.report)).not.toContain('walkableMesh');

    const profiles = await runListProfilesTool();
    expect(profiles.map((profile) => profile.id)).toContain('playable-interior');
    const interior = profiles.find((profile) => profile.id === 'playable-interior');
    expect(interior?.scope).toBe('general');
    expect(interior?.requiredNodePrefixes).toEqual([]);
    expect(interior?.enabledLayers).toEqual(['L0', 'L1', 'L2', 'L3', 'L4']);
    // Example-game contracts live in examples/custom and are not advertised as
    // open-source defaults. They remain loadable by explicit ID for compatibility.
    expect(profiles.some((profile) => profile.id === 'smogport-slot-50x50')).toBe(false);
    expect((await loadProfile('smogport-slot-50x50')).profile.scope).toBe('example-game');
    const inspected = await runInspectSceneNodesTool('test_models/02_room-clear-door.glb');
    expect(inspected.tags.spawn).toContain('SPAWN_entry');
    expect(inspected.tags.zone).toContain('ZONE_back');
    expect(inspected.meshes[0]?.name).toBe('STRUCTURE_demo');
    expect(inspected.meshes[0]?.size).toEqual([8, 2.5, 4]);

    const missing = await runCheckSceneTool({ filePath: 'test_models/missing-agent.glb', profile: 'indie-interior' });
    expect(missing.exitCode).toBe(2);
    expect(missing.error?.code).toBe('INPUT_UNREADABLE');
  }, 120_000);
});
