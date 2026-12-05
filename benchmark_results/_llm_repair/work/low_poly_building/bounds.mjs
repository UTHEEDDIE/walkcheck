import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Vector3, Matrix4 } from 'three';

const file = process.argv[2];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(file);
const root = doc.getRoot();

const unique = new Set();
const rows = [];
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const name = node.getName();
  if (unique.has(name)) continue;
  unique.add(name);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION');
    for (let i = 0; i < pos.getCount(); i += 1) {
      const p = new Vector3().fromArray(pos.getElement(i, [])).applyMatrix4(new Matrix4().fromArray(node.getWorldMatrix()));
      min[0] = Math.min(min[0], p.x); min[1] = Math.min(min[1], p.y); min[2] = Math.min(min[2], p.z);
      max[0] = Math.max(max[0], p.x); max[1] = Math.max(max[1], p.y); max[2] = Math.max(max[2], p.z);
    }
  }
  rows.push({ name, min: min.map((v) => +v.toFixed(2)), max: max.map((v) => +v.toFixed(2)), size: max.map((v, i) => +(v - min[i]).toFixed(2)) });
}
for (const r of rows.sort((a, b) => a.name.localeCompare(b.name))) console.log(JSON.stringify(r));
