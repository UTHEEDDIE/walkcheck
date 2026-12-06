import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Accessor, Document, NodeIO } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';
import { runCheckSceneTool, runInspectSceneNodesTool, runListProfilesTool } from '../src/mcp.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const cli = join(root, 'src', 'cli.ts');
const memoryShim = join(root, 'tests', 'memory-shim.mjs');

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runCli(args: string[]): CliResult {
  const result = spawnSync(process.execPath, ['--import', pathToFileURL(memoryShim).href, '--import', 'tsx', cli, ...args], {
    cwd: root,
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

describe('agent-facing Gatekeeper contract', () => {
  it('prints only valid compact JSON and returns exit 0 for PASS', () => {
    const directory = mkdtempSync(join(tmpdir(), 'gatekeeper-pass-'));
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
    const directory = mkdtempSync(join(tmpdir(), 'gatekeeper-reject-'));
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
    const directory = mkdtempSync(join(tmpdir(), 'gatekeeper-texture-'));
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
    const directory = mkdtempSync(join(tmpdir(), 'gatekeeper-draw-'));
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
    const directory = mkdtempSync(join(tmpdir(), 'gatekeeper-strict-'));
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
    const directory = mkdtempSync(join(tmpdir(), 'gatekeeper-error-'));
    try {
      const result = runCli([
        'check', join(directory, 'missing.glb'), '--profile', 'indie-interior',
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
    expect(profiles.find((profile) => profile.id === 'smogport-slot-50x50')?.scope).toBe('example-game');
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
