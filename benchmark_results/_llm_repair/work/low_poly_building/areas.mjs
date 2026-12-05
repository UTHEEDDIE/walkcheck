import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();

const areas = new Map();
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
    const pts = [];
    let area = 0;
    for (let t = 0; t + 2 < count; t += 3) {
      pts.length = 0;
      for (let k = 0; k < 3; k += 1) {
        const vi = idx ? idx.getScalar(t + k) : t + k;
        pos.getElement(vi, p);
        pts.push(new Vector3(p[0], p[1], p[2]).applyMatrix4(world));
      }
      const ab = pts[1].clone().sub(pts[0]);
      const ac = pts[2].clone().sub(pts[0]);
      area += ab.cross(ac).length() * 0.5;
    }
    areas.set(mat, (areas.get(mat) ?? 0) + area);
  }
}
for (const [mat, a] of [...areas].sort((x, y) => y[1] - x[1])) console.log(mat.padEnd(16), a.toFixed(2));
