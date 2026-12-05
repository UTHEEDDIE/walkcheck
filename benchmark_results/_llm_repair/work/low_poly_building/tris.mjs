import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();
const want = process.argv[3];
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const world = new Matrix4().fromArray(node.getWorldMatrix());
  for (const prim of mesh.listPrimitives()) {
    const mat = prim.getMaterial()?.getName();
    if (mat !== want) continue;
    const pos = prim.getAttribute('POSITION');
    const idx = prim.getIndices();
    const count = idx ? idx.getCount() : pos.getCount();
    const p = [0, 0, 0];
    for (let t = 0; t + 2 < count; t += 3) {
      const vs = [];
      for (let k = 0; k < 3; k += 1) {
        const vi = idx ? idx.getScalar(t + k) : t + k;
        pos.getElement(vi, p);
        vs.push(new Vector3(p[0], p[1], p[2]).applyMatrix4(world));
      }
      const n = vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0]));
      const area = n.length() / 2;
      n.normalize();
      const c = vs[0].clone().add(vs[1]).add(vs[2]).divideScalar(3);
      console.log(node.getName(), 'c', c.toArray().map((v) => +v.toFixed(2)), 'n', n.toArray().map((v) => +v.toFixed(2)), 'area', +area.toFixed(2));
    }
  }
}
