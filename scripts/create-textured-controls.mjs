#!/usr/bin/env node
import { deflateSync } from 'node:zlib';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Accessor, NodeIO } from '@gltf-transform/core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'benchmark_results', '_clean_inputs');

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
function png(size = 64) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = y * (size * 4 + 1) + 1 + x * 4;
      raw[offset] = (x * 4) & 255;
      raw[offset + 1] = (y * 4) & 255;
      raw[offset + 2] = 128;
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

function addTiledMaterial(document, primitive, image) {
  const position = primitive.getAttribute('POSITION');
  const count = position?.getCount() ?? 0;
  const uv = document.createAccessor('tiled-uv', document.getRoot().listBuffers()[0])
    .setType(Accessor.Type.VEC2)
    .setArray(new Float32Array(count * 2).fill(4));
  const texture = document.createTexture('tiled-checker').setImage(image).setMimeType('image/png');
  const material = document.createMaterial('tiled-pbr').setBaseColorTexture(texture);
  material.getBaseColorTextureInfo()?.setWrapS(10497).setWrapT(10497);
  primitive.setAttribute('TEXCOORD_0', uv).setMaterial(material);
}

const io = new NodeIO();

// Textured room: UVs intentionally leave [0,1], sampler is REPEAT.
const room = await io.read(join(ROOT, 'test_models', '02_room-clear-door.glb'));
const roomImage = png();
const roomScene = room.getRoot().getDefaultScene();
for (const node of roomScene.listChildren()) {
  const mesh = node.getMesh();
  if (mesh) for (const primitive of mesh.listPrimitives()) addTiledMaterial(room, primitive, roomImage);
}
const roomPath = join(OUT, '05_textured_tiled_room.glb');
await writeFile(roomPath, await io.writeBinary(room));

// Textured prop: also tiled REPEAT with PIVOT_ROOT.
const prop = await io.read(join(ROOT, 'test_models', '01_prop-box.glb'));
const propImage = png();
for (const node of prop.getRoot().getDefaultScene().listChildren()) {
  node.traverse((child) => {
    const mesh = child.getMesh();
    if (mesh) for (const primitive of mesh.listPrimitives()) addTiledMaterial(prop, primitive, propImage);
  });
}
const propPath = join(OUT, '06_textured_tiled_prop.glb');
await writeFile(propPath, await io.writeBinary(prop));

const manifestPath = join(OUT, 'manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const additions = [
  { file: '05_textured_tiled_room.glb', profile: 'indie-interior', expected: 'PASS' },
  { file: '06_textured_tiled_prop.glb', profile: 'prop-asset', expected: 'PASS' },
];
for (const addition of additions) {
  const index = manifest.findIndex((entry) => entry.file === addition.file);
  if (index >= 0) manifest[index] = addition;
  else manifest.push(addition);
}
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(roomPath);
console.log(propPath);
