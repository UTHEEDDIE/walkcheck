import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();

const stats = new Map();
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  for (const prim of mesh.listPrimitives()) {
    const mat = prim.getMaterial()?.getName() ?? '(none)';
    const pos = prim.getAttribute('POSITION');
    const idx = prim.getIndices();
    const count = idx ? idx.getCount() : pos.getCount();
    const p = [0, 0, 0];
    const edges = new Map();
    for (let t = 0; t + 2 < count; t += 3) {
      const ids = [0, 1, 2].map((k) => (idx ? idx.getScalar(t + k) : t + k));
      const keys = ids.map((vi) => { pos.getElement(vi, p); return p.map((v) => v.toFixed(5)).join(','); });
      for (let k = 0; k < 3; k += 1) {
        const a = keys[k]; const b = keys[(k + 1) % 3];
        const ek = a < b ? `${a}|${b}` : `${b}|${a}`;
        edges.set(ek, (edges.get(ek) ?? 0) + 1);
      }
    }
    let boundary = 0; let nonManifold = 0;
    for (const c of edges.values()) { if (c === 1) boundary += 1; else if (c > 2) nonManifold += 1; }
    const e = stats.get(mat) ?? { boundary: 0, nonManifold: 0, tris: 0, prims: 0 };
    e.boundary += boundary; e.nonManifold += nonManifold; e.tris += count / 3; e.prims += 1;
    stats.set(mat, e);
  }
}
for (const [mat, s] of stats) console.log(mat.padEnd(16), 'prims', String(s.prims).padStart(3), 'tris', String(s.tris).padStart(5), 'boundaryEdges', String(s.boundary).padStart(5), 'nonManifold', s.nonManifold);
