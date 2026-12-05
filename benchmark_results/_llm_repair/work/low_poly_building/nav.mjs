import { analyzeSceneFile } from '../../../../src/analysis.js';

const report = await analyzeSceneFile(process.argv[2], 'playable-interior', {});
const mesh = report.walkableMesh ?? report.agentResults?.[0]?.walkableMesh;
console.log('polygons', mesh.indices.length / 3);
// group triangles into connected components by vertex position
const key = (i) => `${mesh.positions[i * 3].toFixed(3)},${mesh.positions[i * 3 + 1].toFixed(3)},${mesh.positions[i * 3 + 2].toFixed(3)}`;
const parent = new Map();
const find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent.set(a, b); };
for (let t = 0; t < mesh.indices.length; t += 3) {
  const a = key(mesh.indices[t]); const b = key(mesh.indices[t + 1]); const c = key(mesh.indices[t + 2]);
  for (const v of [a, b, c]) if (!parent.has(v)) parent.set(v, v);
  union(a, b); union(b, c);
}
const comps = new Map();
for (let t = 0; t < mesh.indices.length; t += 3) {
  const a = key(mesh.indices[t]);
  const root = find(a);
  const p = [0, 0, 0];
  for (let k = 0; k < 3; k += 1) {
    const vi = mesh.indices[t + k];
    p[0] += mesh.positions[vi * 3]; p[1] += mesh.positions[vi * 3 + 1]; p[2] += mesh.positions[vi * 3 + 2];
  }
  const entry = comps.get(root) ?? { tris: 0, cx: 0, cy: 0, cz: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  entry.tris += 1; entry.cx += p[0] / 3; entry.cy += p[1] / 3; entry.cz += p[2] / 3;
  for (const vi of [mesh.indices[t], mesh.indices[t + 1], mesh.indices[t + 2]]) {
    for (let axis = 0; axis < 3; axis += 1) {
      const v = mesh.positions[vi * 3 + axis];
      entry.min[axis] = Math.min(entry.min[axis], v);
      entry.max[axis] = Math.max(entry.max[axis], v);
    }
  }
  comps.set(root, entry);
}
for (const [, c] of [...comps.entries()].sort((a, b) => b[1].tris - a[1].tris)) {
  console.log(JSON.stringify({ tris: c.tris, center: [c.cx / c.tris, c.cy / c.tris, c.cz / c.tris].map((v) => +v.toFixed(2)), min: c.min.map((v) => +v.toFixed(2)), max: c.max.map((v) => +v.toFixed(2)) }));
}
