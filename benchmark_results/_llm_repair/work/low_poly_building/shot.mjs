// Renders a simple shaded montage so before/after geometry can be compared.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const [, , input, outFile, cullFlag] = process.argv;
const cull = cullFlag !== '0';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const root = doc.getRoot();

const tris = [];
let gmin = [Infinity, Infinity, Infinity];
let gmax = [-Infinity, -Infinity, -Infinity];
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const world = new Matrix4().fromArray(node.getWorldMatrix());
  for (const prim of mesh.listPrimitives()) {
    const mat = prim.getMaterial()?.getName() ?? '(none)';
    const pos = prim.getAttribute('POSITION');
    const idx = prim.getIndices();
    const count = idx ? idx.getCount() : pos.getCount();
    const p = [0, 0, 0];
    for (let t = 0; t + 2 < count; t += 3) {
      const tri = [];
      for (let k = 0; k < 3; k += 1) {
        const vi = idx ? idx.getScalar(t + k) : t + k;
        pos.getElement(vi, p);
        const v = new Vector3(p[0], p[1], p[2]).applyMatrix4(world);
        tri.push(v);
        for (let a = 0; a < 3; a += 1) { gmin[a] = Math.min(gmin[a], v.getComponent(a)); gmax[a] = Math.max(gmax[a], v.getComponent(a)); }
      }
      tris.push({ tri, mat });
    }
  }
}
const center = new Vector3((gmin[0] + gmax[0]) / 2, (gmin[1] + gmax[1]) / 2, (gmin[2] + gmax[2]) / 2);
const TILE = 360;
const views = [new Vector3(0, 0.2, 1), new Vector3(1, 0.35, 0.5), new Vector3(-0.6, 0.3, -1), new Vector3(0.4, 1, 0.4)];
const palettes = new Map();
let next = 0;
function color(mat) {
  if (!palettes.has(mat)) {
    const hues = [[0.72, 0.55, 0.42], [0.85, 0.83, 0.78], [0.42, 0.55, 0.7], [0.5, 0.65, 0.4], [0.35, 0.45, 0.6], [0.75, 0.6, 0.45], [0.4, 0.4, 0.42], [0.6, 0.6, 0.55], [0.85, 0.7, 0.5], [0.55, 0.5, 0.4], [0.32, 0.34, 0.38], [0.7, 0.72, 0.6], [0.5, 0.4, 0.3], [0.45, 0.48, 0.52]];
    palettes.set(mat, hues[next++ % hues.length]);
  }
  return palettes.get(mat);
}
const montage = Buffer.alloc(TILE * 2 * TILE * 2 * 3, 22);
for (let vi = 0; vi < views.length; vi += 1) {
  const dir = views[vi].clone().normalize();
  const up = Math.abs(dir.y) > 0.95 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0);
  const right = new Vector3().crossVectors(up, dir).normalize();
  const camUp = new Vector3().crossVectors(dir, right).normalize();
  const scale = TILE / Number(process.argv[5] ?? 9.5);
  const depth = new Float32Array(TILE * TILE).fill(Infinity);
  const rgb = new Float32Array(TILE * TILE * 3);
  const project = (v) => {
    const rel = v.clone().sub(center);
    return [TILE / 2 + rel.dot(right) * scale, TILE / 2 - rel.dot(camUp) * scale, -rel.dot(dir)];
  };
  for (const { tri, mat } of tris) {
    const [a, b, c] = tri;
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    if (normal.lengthSq() < 1e-18) continue;
    normal.normalize();
    if (cull && normal.dot(dir) <= 0) continue;
    const pa = project(a), pb = project(b), pc = project(c);
    const minX = Math.max(0, Math.floor(Math.min(pa[0], pb[0], pc[0])));
    const maxX = Math.min(TILE - 1, Math.ceil(Math.max(pa[0], pb[0], pc[0])));
    const minY = Math.max(0, Math.floor(Math.min(pa[1], pb[1], pc[1])));
    const maxY = Math.min(TILE - 1, Math.ceil(Math.max(pa[1], pb[1], pc[1])));
    if (minX > maxX || minY > maxY) continue;
    const area = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]);
    if (Math.abs(area) < 1e-9) continue;
    const base = color(mat);
    const light = 0.5 + 0.5 * Math.abs(normal.dot(new Vector3(0.35, 0.85, 0.3).normalize()));
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const w0 = ((pb[0] - x) * (pc[1] - y) - (pb[1] - y) * (pc[0] - x)) / area;
        const w1 = ((pc[0] - x) * (pa[1] - y) - (pc[1] - y) * (pa[0] - x)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const z = w0 * pa[2] + w1 * pb[2] + w2 * pc[2];
        const o = y * TILE + x;
        if (z < depth[o]) {
          depth[o] = z;
          rgb[o * 3] = base[0] * light;
          rgb[o * 3 + 1] = base[1] * light;
          rgb[o * 3 + 2] = base[2] * light;
        }
      }
    }
  }
  const ox = (vi % 2) * TILE;
  const oy = Math.floor(vi / 2) * TILE;
  const W = TILE * 2;
  for (let y = 0; y < TILE; y += 1) {
    for (let x = 0; x < TILE; x += 1) {
      const src = (y * TILE + x) * 3;
      const dst = ((oy + y) * W + ox + x) * 3;
      montage[dst] = Math.round(Math.min(1, rgb[src]) * 255);
      montage[dst + 1] = Math.round(Math.min(1, rgb[src + 1]) * 255);
      montage[dst + 2] = Math.round(Math.min(1, rgb[src + 2]) * 255);
    }
  }
}

const W = TILE * 2, H = TILE * 2;
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y += 1) {
  raw[y * (W * 3 + 1)] = 0;
  montage.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
}
const crcTable = [];
for (let n = 0; n < 256; n += 1) { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, cr]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(outFile, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('wrote', outFile, 'tris', tris.length);
