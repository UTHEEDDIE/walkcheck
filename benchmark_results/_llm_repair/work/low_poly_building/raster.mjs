// Minimal software rasterizer: compares back-face culled vs double-sided renders.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix3, Matrix4, Vector3 } from 'three';
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const [, , input, outPrefix] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const root = doc.getRoot();

const materials = [];
const matIndex = new Map();
const trianglesByMat = new Map();
let gmin = [Infinity, Infinity, Infinity];
let gmax = [-Infinity, -Infinity, -Infinity];
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const world = new Matrix4().fromArray(node.getWorldMatrix());
  const normalMatrix = new Matrix3().getNormalMatrix(world);
  for (const prim of mesh.listPrimitives()) {
    const mat = prim.getMaterial()?.getName() ?? '(none)';
    if (!matIndex.has(mat)) { matIndex.set(mat, materials.length); materials.push(mat); }
    const mi = matIndex.get(mat);
    const list = trianglesByMat.get(mi) ?? [];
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
      list.push(tri);
    }
    trianglesByMat.set(mi, list);
  }
}

const center = new Vector3((gmin[0] + gmax[0]) / 2, (gmin[1] + gmax[1]) / 2, (gmin[2] + gmax[2]) / 2);
const W = 480;
const scale = W / 9.0;

function render(direction, cull) {
  const dir = direction.clone().normalize();
  const up = Math.abs(dir.y) > 0.95 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0);
  const right = new Vector3().crossVectors(up, dir).normalize();
  const camUp = new Vector3().crossVectors(dir, right).normalize();
  const depth = new Float32Array(W * W).fill(Infinity);
  const mat = new Int16Array(W * W).fill(-1);
  const project = (v) => {
    const rel = v.clone().sub(center);
    return [W / 2 + rel.dot(right) * scale, W / 2 - rel.dot(camUp) * scale, -rel.dot(dir)];
  };
  for (const [mi, tris] of trianglesByMat) {
    for (const tri of tris) {
      const [a, b, c] = tri;
      const normal = b.clone().sub(a).cross(c.clone().sub(a));
      const facing = normal.dot(dir);
      if (cull && facing <= 0) continue;
      const pa = project(a), pb = project(b), pc = project(c);
      const minX = Math.max(0, Math.floor(Math.min(pa[0], pb[0], pc[0])));
      const maxX = Math.min(W - 1, Math.ceil(Math.max(pa[0], pb[0], pc[0])));
      const minY = Math.max(0, Math.floor(Math.min(pa[1], pb[1], pc[1])));
      const maxY = Math.min(W - 1, Math.ceil(Math.max(pa[1], pb[1], pc[1])));
      if (minX > maxX || minY > maxY) continue;
      const area = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]);
      if (Math.abs(area) < 1e-9) continue;
      // material tint
      const tint = [((mi * 97) % 200 + 40) / 255, ((mi * 57) % 200 + 40) / 255, ((mi * 157) % 200 + 40) / 255];
      const shade = 0.45 + 0.55 * Math.abs(normal.clone().normalize().dot(new Vector3(0.4, 0.8, 0.2).normalize()));
      for (let y = minY; y <= maxY; y += 1) {
        for (let x = minX; x <= maxX; x += 1) {
          const w0 = ((pb[0] - x) * (pc[1] - y) - (pb[1] - y) * (pc[0] - x)) / area;
          const w1 = ((pc[0] - x) * (pa[1] - y) - (pc[1] - y) * (pa[0] - x)) / area;
          const w2 = 1 - w0 - w1;
          if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
          const z = w0 * pa[2] + w1 * pb[2] + w2 * pc[2];
          const o = y * W + x;
          if (z < depth[o]) { depth[o] = z; mat[o] = mi; }
        }
      }
    }
  }
  return { mat, depth };
}

function png(width, height, rgb) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 3 + 1)] = 0;
    rgb.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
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
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const views = {
  front: new Vector3(0, 0.25, 1),
  side: new Vector3(1, 0.25, 0.4),
  back: new Vector3(-0.3, 0.3, -1),
  top: new Vector3(0.2, 1, 0.2),
  topclose: new Vector3(0.4, 1, 0.5),
};
const summary = {};
for (const [name, dir] of Object.entries(views)) {
  const culled = render(dir, true);
  const all = render(dir, false);
  const counts = new Map();
  // pixels where double-sided render shows a material that culled render does not
  let total = 0;
  for (let i = 0; i < W * W; i += 1) {
    if (all.mat[i] >= 0) total += 1;
    if (all.mat[i] >= 0 && all.mat[i] !== culled.mat[i]) {
      const m = all.mat[i];
      counts.set(m, (counts.get(m) ?? 0) + 1);
    }
  }
  const lostByMat = [...counts.entries()].map(([m, n]) => [materials[m], n, +((n / Math.max(1, total)) * 100).toFixed(1)]).sort((a, b) => b[1] - a[1]);
  summary[name] = { coverage: total, lost: lostByMat };
  // write a diff image: red where double-sided-only material is visible
  const buf = Buffer.alloc(W * W * 3);
  for (let i = 0; i < W * W; i += 1) {
    let r = 30, g = 30, b = 40;
    if (all.mat[i] >= 0) { r = 180; g = 180; b = 190; }
    if (culled.mat[i] >= 0) { r = 80; g = 90; b = 100; }
    if (all.mat[i] >= 0 && all.mat[i] !== culled.mat[i]) { r = 255; g = 40; b = 40; }
    buf[i * 3] = r; buf[i * 3 + 1] = g; buf[i * 3 + 2] = b;
  }
  writeFileSync(`${outPrefix}-${name}.png`, png(W, W, buf));
}
console.log(JSON.stringify(summary, null, 1));
