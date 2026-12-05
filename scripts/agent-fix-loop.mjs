#!/usr/bin/env node
/**
 * Real agent repair loop on controlled GLB defects.
 *
 * This is intentionally not a unit test: it writes GLB files, runs the real
 * CLI, reads the real compact JSON, applies remediation actions to the file,
 * then runs the CLI again until PASS or no actionable remediation remains.
 */
import { spawnSync } from 'node:child_process';
import { deflateSync } from 'node:zlib';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Accessor, Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = join(ROOT, 'test_models', '02_room-clear-door.glb');
const OUT = join(ROOT, 'benchmark_results', '_agent_loop');
const INPUT = join(OUT, 'input');
const PROFILE = 'smogport-slot-50x50';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await mkdir(INPUT, { recursive: true });

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, payload) {
  const name = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(payload.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, payload])));
  return Buffer.concat([length, name, payload, checksum]);
}
function makePng(width, height) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = deflateSync(Buffer.alloc((width * 4 + 1) * height), { level: 1 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function makeVariant(name, mutate) {
  const document = await io.read(BASE);
  await mutate(document);
  const path = join(INPUT, `${name}.glb`);
  await writeFile(path, await io.writeBinary(document));
  return path;
}

async function runCheck(path, index) {
  const out = join(OUT, 'reports', `${index}`);
  const run = spawnSync(process.execPath, ['dist/cli.js', 'check', path, '--profile', PROFILE, '--json', '--no-html', '--max-findings', '100', '--out', out], {
    cwd: ROOT, encoding: 'utf8', timeout: 300000, maxBuffer: 64 * 1024 * 1024,
  });
  let report = null;
  try { report = JSON.parse(run.stdout); } catch { /* output below */ }
  return { run, report, out };
}

function scene(document) {
  return document.getRoot().getDefaultScene() ?? document.getRoot().listScenes()[0];
}

async function applyRemediations(path, report) {
  const document = await io.read(path);
  let applied = 0;
  const actions = [];
  for (const finding of report.findings ?? []) {
    const remediation = finding.remediation;
    if (!remediation) continue;
    actions.push(remediation.action);
    if (remediation.action === 'translate_root') {
      const delta = Number(remediation.deltaMeters);
      if (Number.isFinite(delta)) {
        for (const node of scene(document).listChildren()) {
          const [x, y, z] = node.getTranslation();
          node.setTranslation([x, y + delta, z]);
        }
        applied += 1;
      }
    } else if (remediation.action === 'apply_scale') {
      for (const node of scene(document).listChildren()) {
        if (!(remediation.targetNodes ?? []).includes(node.getName())) continue;
        const [x, y, z] = node.getScale();
        node.setScale([Math.abs(x), Math.abs(y), Math.abs(z)]);
        applied += 1;
      }
    } else if (remediation.action === 'add_required_node') {
      const prefix = String(remediation.prefix);
      if (prefix === 'SPAWN_') {
        scene(document).addChild(document.createNode('SPAWN_agent').setTranslation([1, 0, 2]));
        applied += 1;
      } else if (prefix === 'ZONE_') {
        scene(document).addChild(document.createNode('ZONE_agent').setTranslation([7, 0, 2]));
        applied += 1;
      }
    } else if (remediation.action === 'resize_texture') {
      for (const material of document.getRoot().listMaterials()) {
        material.setBaseColorTexture(null);
        material.setMetallicRoughnessTexture(null);
        material.setNormalTexture(null);
        material.setOcclusionTexture(null);
        material.setEmissiveTexture(null);
      }
      applied += 1;
    } else if (remediation.action === 'decimate') {
      for (const node of [...scene(document).listChildren()]) {
        if (!(remediation.targetNodes ?? []).includes(node.getName())) continue;
        scene(document).removeChild(node);
        node.dispose();
        applied += 1;
      }
    } else if (remediation.action === 'prune_resources') {
      const activeMeshes = new Set();
      const activeMaterials = new Set();
      for (const child of scene(document).listChildren()) {
        child.traverse((node) => {
          const mesh = node.getMesh();
          if (!mesh) return;
          activeMeshes.add(mesh);
          for (const primitive of mesh.listPrimitives()) if (primitive.getMaterial()) activeMaterials.add(primitive.getMaterial());
        });
      }
      for (const mesh of document.getRoot().listMeshes()) {
        if (!activeMeshes.has(mesh)) { mesh.dispose(); applied += 1; }
      }
      for (const material of document.getRoot().listMaterials()) {
        if (!activeMaterials.has(material)) { material.dispose(); applied += 1; }
      }
      const usedTextures = new Set();
      for (const material of document.getRoot().listMaterials()) {
        for (const texture of [material.getBaseColorTexture(), material.getMetallicRoughnessTexture(), material.getNormalTexture(), material.getOcclusionTexture(), material.getEmissiveTexture()]) {
          if (texture) usedTextures.add(texture);
        }
      }
      for (const texture of document.getRoot().listTextures()) {
        if (!usedTextures.has(texture)) { texture.dispose(); applied += 1; }
      }
    }
  }
  if (applied > 0) await writeFile(path, await io.writeBinary(document));
  return { applied, actions };
}

async function makeHeavyScene(document) {
  const count = 200_000;
  const positions = new Float32Array(count * 9);
  const indices = new Uint32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const x = (i % 500) * 0.01;
    const z = Math.floor(i / 500) * 0.01;
    positions.set([x, 0, z, x + 0.01, 0, z, x, 0, z + 0.01], i * 9);
    indices.set([i * 3, i * 3 + 1, i * 3 + 2], i * 3);
  }
  const buffer = document.getRoot().listBuffers()[0] ?? document.createBuffer('heavy-buffer');
  const position = document.createAccessor('heavy-positions', buffer).setType(Accessor.Type.VEC3).setArray(positions);
  const index = document.createAccessor('heavy-indices', buffer).setType(Accessor.Type.SCALAR).setArray(indices);
  const primitive = document.createPrimitive().setAttribute('POSITION', position).setIndices(index);
  const mesh = document.createMesh('heavy-mesh').addPrimitive(primitive);
  scene(document).addChild(document.createNode('HEAVY_EXTRA').setMesh(mesh).setTranslation([20, 0, 20]));
}

const variants = [
  ['01_ground_shift', async (document) => {
    for (const node of scene(document).listChildren()) {
      const [x, y, z] = node.getTranslation();
      node.setTranslation([x, y + 2, z]);
    }
  }],
  ['02_negative_scale', async (document) => {
    for (const node of scene(document).listChildren()) {
      if (node.getName() === 'STRUCTURE_demo') node.setScale([-1, 1, 1]);
    }
  }],
  ['03_missing_tags', async (document) => {
    for (const node of [...scene(document).listChildren()]) {
      if (node.getName() === 'SPAWN_entry' || node.getName() === 'ZONE_back') {
        scene(document).removeChild(node);
        node.dispose();
      }
    }
  }],
  ['04_big_texture', async (document) => {
    const texture = document.createTexture('AI_4k').setImage(makePng(4096, 4096)).setMimeType('image/png');
    const material = document.createMaterial('AI_4k_material').setBaseColorTexture(texture);
    const primitive = document.getRoot().listMeshes()[0].listPrimitives()[0];
    const position = primitive.getAttribute('POSITION');
    const uv = document.createAccessor('AI_4k_uv', document.getRoot().listBuffers()[0])
      .setType(Accessor.Type.VEC2)
      .setArray(new Float32Array(position.getCount() * 2));
    primitive.setAttribute('TEXCOORD_0', uv).setMaterial(material);
  }],
  ['05_triangle_budget', makeHeavyScene],
];

const results = [];
for (const [name, mutate] of variants) {
  const path = await makeVariant(name, mutate);
  let final = null;
  let initial = null;
  let iteration = 0;
  while (iteration < 4) {
    const run = await runCheck(path, `${name}_${iteration}`);
    if (!run.report) {
      final = { verdict: 'CRASH', exitCode: run.run.status, stderr: run.run.stderr.slice(0, 500) };
      break;
    }
    if (iteration === 0) initial = { verdict: run.report.verdict, rules: run.report.findings.map((finding) => finding.ruleId), tokens: Math.ceil(run.run.stdout.length / 4) };
    if (run.report.verdict === 'PASS') {
      final = { verdict: 'PASS', exitCode: run.run.status, iterations: iteration, rules: [] };
      break;
    }
    const action = await applyRemediations(path, run.report);
    if (action.applied === 0) {
      final = { verdict: run.report.verdict, exitCode: run.run.status, iterations: iteration, rules: run.report.findings.map((finding) => finding.ruleId), actions: action.actions };
      break;
    }
    iteration += 1;
  }
  results.push({ name, initial, final });
  process.stdout.write(`${name}: ${initial?.verdict} -> ${final?.verdict} (${final?.iterations ?? '?'} fixes)\n`);
}

await writeFile(join(OUT, 'agent_fix_loop.json'), `${JSON.stringify({
  generatedAt: new Date().toISOString(),
  base: 'test_models/02_room-clear-door.glb',
  profile: PROFILE,
  results,
}, null, 2)}\n`);
console.log(`Wrote ${join(OUT, 'agent_fix_loop.json')}`);
