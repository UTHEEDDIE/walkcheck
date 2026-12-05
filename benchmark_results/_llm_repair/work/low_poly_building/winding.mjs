import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();

const perMaterial = new Map();
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  for (const prim of mesh.listPrimitives()) {
    const mat = prim.getMaterial()?.getName() ?? '(none)';
    const pos = prim.getAttribute('POSITION');
    const nrm = prim.getAttribute('NORMAL');
    const idx = prim.getIndices();
    const count = idx ? idx.getCount() : pos.getCount();
    const p = [0, 0, 0];
    const a = [0, 0, 0];
    const b = [0, 0, 0];
    const c = [0, 0, 0];
    let agree = 0;
    let disagree = 0;
    let vol = 0;
    for (let t = 0; t + 2 < count; t += 3) {
      for (let k = 0; k < 3; k += 1) {
        const vi = idx ? idx.getScalar(t + k) : t + k;
        pos.getElement(vi, p);
        if (k === 0) { a[0] = p[0]; a[1] = p[1]; a[2] = p[2]; }
        else if (k === 1) { b[0] = p[0]; b[1] = p[1]; b[2] = p[2]; }
        else { c[0] = p[0]; c[1] = p[1]; c[2] = p[2]; }
      }
      const ab = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const ac = new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      const gn = ab.clone().cross(ac);
      if (gn.lengthSq() < 1e-20) continue;
      gn.normalize();
      // average stored normal
      const sn = new Vector3();
      for (let k = 0; k < 3; k += 1) {
        const vi = idx ? idx.getScalar(t + k) : t + k;
        nrm.getElement(vi, p);
        sn.x += p[0]; sn.y += p[1]; sn.z += p[2];
      }
      sn.normalize();
      if (sn.lengthSq() > 0) {
        if (gn.dot(sn) >= 0) agree += 1; else disagree += 1;
      }
      // signed volume of tetra from origin
      vol += new Vector3(a[0], a[1], a[2]).dot(ab.clone().cross(new Vector3(c[0], c[1], c[2])));
    }
    const entry = perMaterial.get(mat) ?? { agree: 0, disagree: 0, vol: 0 };
    entry.agree += agree; entry.disagree += disagree; entry.vol += vol;
    perMaterial.set(mat, entry);
  }
}
for (const [mat, e] of perMaterial) {
  console.log(mat.padEnd(16), 'agree', e.agree, 'disagree', e.disagree, 'signedVolLocal', (e.vol / 6).toFixed(3));
}
