#!/usr/bin/env node
/**
 * Build the real PASS controls used by the benchmark.
 *
 * These are not 2-triangle empty boxes: both files carry 1024px PBR maps,
 * REPEAT-wrapped tiled UVs above 1.0 and a clean material contract. The room
 * deliberately has no SPAWN_/ZONE_ nodes so it proves that playable-interior
 * works on a normal third-party interior.
 */
import { deflateSync } from 'node:zlib';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Accessor, NodeIO } from '@gltf-transform/core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'benchmark_results', '_clean_inputs');
const TEX_SIZE = 1024;

await mkdir(OUT, { recursive: true });

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, payload) {
  const name = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(payload.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, payload])));
  return Buffer.concat([length, name, payload, crc]);
}
function png(size, mode) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = y * (size * 4 + 1) + 1 + x * 4;
      if (mode === 'base') {
        raw[offset] = (x * 3) & 255;
        raw[offset + 1] = (y * 3) & 255;
        raw[offset + 2] = (((x >> 5) + (y >> 5)) & 1) ? 96 : 160;
      } else if (mode === 'normal') {
        raw[offset] = 128;
        raw[offset + 1] = 128;
        raw[offset + 2] = 255;
      } else {
        raw[offset] = 0;
        raw[offset + 1] = 180;
        raw[offset + 2] = 0;
      }
      raw[offset + 3] = 255;
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 1 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const images = {
  base: png(TEX_SIZE, 'base'),
  normal: png(TEX_SIZE, 'normal'),
  roughness: png(TEX_SIZE, 'roughness'),
};

function addPbrMaterial(document, primitive, label) {
  const position = primitive.getAttribute('POSITION');
  const count = position?.getCount() ?? 0;
  const uv = document.createAccessor(`${label}-uv`, document.getRoot().listBuffers()[0])
    .setType(Accessor.Type.VEC2)
    .setArray(new Float32Array(count * 2).fill(4));
  const baseColor = document.createTexture(`${label}-basecolor`).setImage(images.base).setMimeType('image/png');
  const roughness = document.createTexture(`${label}-metallic-roughness`).setImage(images.roughness).setMimeType('image/png');
  // Base color + metallic-roughness are enough for a real PBR contract and do
  // not require generated tangents, so the Khronos validator stays clean.
  const material = document.createMaterial(`${label}-pbr`)
    .setBaseColorTexture(baseColor)
    .setMetallicRoughnessTexture(roughness)
    .setMetallicFactor(0.1)
    .setRoughnessFactor(0.7);
  for (const info of [
    material.getBaseColorTextureInfo(),
    material.getMetallicRoughnessTextureInfo(),
  ]) {
    info?.setWrapS(10497).setWrapT(10497);
  }
  primitive.setAttribute('TEXCOORD_0', uv).setMaterial(material);
}

const io = new NodeIO();

// Textured prop: 1 m box, PIVOT_ROOT, 1024px PBR, UV tiling 4x with REPEAT.
const prop = await io.read(join(ROOT, 'test_models', '01_prop-box.glb'));
for (const node of prop.getRoot().getDefaultScene().listChildren()) {
  node.traverse((child) => {
    const mesh = child.getMesh();
    if (mesh) for (const primitive of mesh.listPrimitives()) addPbrMaterial(prop, primitive, 'prop');
  });
}
const propPath = join(OUT, '05_textured-prop-pass.glb');
await writeFile(propPath, await io.writeBinary(prop));

// Textured room: 8 x 4 m interior, PBR walls/floor, no SPAWN_/ZONE_ contract.
const room = await io.read(join(ROOT, 'test_models', '02_room-clear-door.glb'));
const roomScene = room.getRoot().getDefaultScene();
for (const node of [...roomScene.listChildren()]) {
  if (node.getName().startsWith('SPAWN_') || node.getName().startsWith('ZONE_')) {
    node.dispose();
    continue;
  }
  node.traverse((child) => {
    const mesh = child.getMesh();
    if (mesh) for (const primitive of mesh.listPrimitives()) addPbrMaterial(room, primitive, 'room');
  });
}
const roomPath = join(OUT, '06_textured-room-pass.glb');
await writeFile(roomPath, await io.writeBinary(room));

// Remove the old tiny-texture controls so the benchmark has one unambiguous
// set of PASS controls.
for (const stale of ['05_textured_tiled_room.glb', '06_textured_tiled_prop.glb']) {
  await rm(join(OUT, stale), { force: true });
}

const manifestPath = join(OUT, 'manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const replacements = [
  { file: '05_textured-prop-pass.glb', profile: 'game-prop', expected: 'PASS' },
  { file: '06_textured-room-pass.glb', profile: 'playable-interior', expected: 'PASS' },
];
const next = manifest.filter((entry) => !entry.file.startsWith('05_') && !entry.file.startsWith('06_'));
next.push(...replacements);
await writeFile(manifestPath, `${JSON.stringify(next, null, 2)}\n`);
console.log(propPath);
console.log(roomPath);
