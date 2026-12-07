import { spawnSync } from 'node:child_process';
import { linkSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Accessor, Document, NodeIO } from '@gltf-transform/core';
import { afterAll, describe, expect, it } from 'vitest';
import { optimizeScene } from '../src/optimize.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const cli = join(root, 'src', 'cli.ts');
const temporaryDirectories: string[] = [];

function temporaryDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), 'walkcheck-optimize-'));
  temporaryDirectories.push(directory);
  return directory;
}

afterAll(() => {
  for (const directory of temporaryDirectories) rmSync(directory, { recursive: true, force: true });
});

async function makeFloorScene(): Promise<Uint8Array> {
  const document = new Document();
  const buffer = document.createBuffer('scene-buffer');
  const size = 12;
  const extent = 6;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let z = 0; z <= size; z += 1) {
    for (let x = 0; x <= size; x += 1) {
      positions.push((x / size) * extent - extent / 2, 0, (z / size) * extent - extent / 2);
    }
  }
  for (let z = 0; z < size; z += 1) {
    for (let x = 0; x < size; x += 1) {
      const a = z * (size + 1) + x;
      indices.push(a, a + size + 1, a + 1, a + 1, a + size + 1, a + size + 2);
    }
  }

  const position = document.createAccessor('positions', buffer)
    .setType(Accessor.Type.VEC3)
    .setArray(new Float32Array(positions));
  const index = document.createAccessor('indices', buffer)
    .setType(Accessor.Type.SCALAR)
    .setArray(new Uint16Array(indices));
  const material = document.createMaterial('mat-floor').setBaseColorFactor([0.7, 0.7, 0.7, 1]);
  const primitive = document.createPrimitive()
    .setAttribute('POSITION', position)
    .setIndices(index)
    .setMaterial(material);
  const mesh = document.createMesh('floor-mesh').addPrimitive(primitive);

  const structure = document.createNode('STRUCTURE_floor').setMesh(mesh).setExtras({ role: 'structure' });
  const spawn = document.createNode('SPAWN_test').setTranslation([0, 0.1, 0]).setExtras({ role: 'spawn' });
  const zone = document.createNode('ZONE_test').setTranslation([1.5, 0.1, 1.5]).setExtras({ role: 'zone' });
  const scene = document.createScene('scene').addChild(structure).addChild(spawn).addChild(zone);
  document.getRoot().setDefaultScene(scene);
  return new NodeIO().writeBinary(document);
}

function readGlbJson(path: string): Record<string, unknown> {
  const bytes = readFileSync(path);
  const jsonLength = bytes.readUInt32LE(12);
  return JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength).trim()) as Record<string, unknown>;
}

function nodeNames(json: Record<string, unknown>): string[] {
  return ((json.nodes ?? []) as Array<{ name?: string }>).map((node) => node.name ?? '');
}

describe('gltfpack optimization', () => {
  it('optimizes a copy, keeps gameplay names and extras, and validates the result', async () => {
    const directory = temporaryDirectory();
    const input = join(directory, 'floor.glb');
    const output = join(directory, 'floor.optimized.glb');
    const source = await makeFloorScene();
    writeFileSync(input, source);

    const result = await optimizeScene({ inputPath: input, outputPath: output });
    expect(result.inputBytes).toBeGreaterThan(0);
    expect(result.outputBytes).toBeGreaterThan(0);
    expect(readFileSync(input).equals(Buffer.from(source))).toBe(true);

    const json = readGlbJson(output);
    expect(nodeNames(json)).toEqual(expect.arrayContaining(['STRUCTURE_floor', 'SPAWN_test', 'ZONE_test']));
    const nodes = (json.nodes ?? []) as Array<{ name?: string; extras?: unknown }>;
    expect(nodes.find((node) => node.name === 'SPAWN_test')?.extras).toEqual({ role: 'spawn' });
    expect(((json.materials ?? []) as Array<{ name?: string }>).map((material) => material.name)).toContain('mat-floor');
    expect(((json.extensionsUsed ?? []) as string[])).toContain('EXT_meshopt_compression');

    const checked = spawnSync(process.execPath, ['--import', 'tsx', cli, 'check', output, '--profile', 'playable-interior', '--out', join(directory, 'report'), '--json', '--no-html'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 120_000,
    });
    expect(checked.status).toBe(0);
    const report = JSON.parse(checked.stdout) as { verdict: string; findings: Array<{ ruleId: string }> };
    expect(report.verdict).toBe('PASS');
    expect(report.findings).toEqual([]);
  }, 120_000);

  it('refuses to overwrite an output unless force is set', async () => {
    const directory = temporaryDirectory();
    const input = join(directory, 'floor.glb');
    const output = join(directory, 'floor.optimized.glb');
    writeFileSync(input, await makeFloorScene());
    await optimizeScene({ inputPath: input, outputPath: output });

    await expect(optimizeScene({ inputPath: input, outputPath: output }))
      .rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await expect(optimizeScene({ inputPath: input, outputPath: output, force: true }))
      .resolves.toMatchObject({ outputPath: output });
  }, 120_000);

  it('counts external .gltf resources in the reported output size', async () => {
    const directory = temporaryDirectory();
    const input = join(directory, 'floor.glb');
    const output = join(directory, 'floor.optimized.gltf');
    writeFileSync(input, await makeFloorScene());

    const result = await optimizeScene({ inputPath: input, outputPath: output });
    expect(result.outputBytes).toBeGreaterThan(readFileSync(output).byteLength);
  }, 120_000);

  it('refuses an output that is a hard link to the input', async () => {
    const directory = temporaryDirectory();
    const input = join(directory, 'floor.glb');
    const linked = join(directory, 'floor-link.glb');
    writeFileSync(input, await makeFloorScene());
    linkSync(input, linked);

    await expect(optimizeScene({ inputPath: input, outputPath: linked }))
      .rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
  }, 120_000);

  it('rejects invalid paths, formats and options', async () => {
    const directory = temporaryDirectory();
    const input = join(directory, 'floor.glb');
    const output = join(directory, 'floor.optimized.glb');
    const text = join(directory, 'notes.txt');
    writeFileSync(input, await makeFloorScene());
    writeFileSync(text, 'not a scene');

    await expect(optimizeScene({ inputPath: input, outputPath: input }))
      .rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await expect(optimizeScene({ inputPath: join(directory, 'missing.glb'), outputPath: output }))
      .rejects.toMatchObject({ code: 'INPUT_UNREADABLE' });
    await expect(optimizeScene({ inputPath: text, outputPath: output }))
      .rejects.toMatchObject({ code: 'UNSUPPORTED_FORMAT' });
    await expect(optimizeScene({ inputPath: input, outputPath: join(directory, 'floor.optimized.txt') }))
      .rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await expect(optimizeScene({ inputPath: input, outputPath: output, textures: 'bogus' as never }))
      .rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await expect(optimizeScene({ inputPath: input, outputPath: output, textures: '' as never }))
      .rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await expect(optimizeScene({ inputPath: input, outputPath: output, simplify: 1 }))
      .rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
  }, 120_000);
});
