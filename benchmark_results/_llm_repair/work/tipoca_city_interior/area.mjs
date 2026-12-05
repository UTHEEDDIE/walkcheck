import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';

const [src] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const root = doc.getRoot();
const scene = root.getDefaultScene() || root.listScenes()[0];

function matrixOf(node, parentMatrix, out) {
  const t = new THREE.Vector3().fromArray(node.getTranslation());
  const q = new THREE.Quaternion().fromArray(node.getRotation());
  const s = new THREE.Vector3().fromArray(node.getScale());
  const local = new THREE.Matrix4().compose(t, q, s);
  out.multiplyMatrices(parentMatrix, local);
  return out;
}

const rows = [];
function walk(node, parentMatrix) {
  const world = matrixOf(node, parentMatrix, new THREE.Matrix4());
  const mesh = node.getMesh();
  if (mesh) {
    const areaByMat = new Map();
    for (const prim of mesh.listPrimitives()) {
      const mat = prim.getMaterial();
      const name = mat ? mat.getName() : '(none)';
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const idx = prim.getIndices();
      const count = idx ? idx.getCount() : pos.getCount();
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      let area = 0;
      for (let i = 0; i < count; i += 3) {
        const ia = idx ? idx.getScalar(i) : i;
        const ib = idx ? idx.getScalar(i + 1) : i + 1;
        const ic = idx ? idx.getScalar(i + 2) : i + 2;
        a.fromArray(pos.getElement(ia, [])).applyMatrix4(world);
        b.fromArray(pos.getElement(ib, [])).applyMatrix4(world);
        c.fromArray(pos.getElement(ic, [])).applyMatrix4(world);
        b.sub(a); c.sub(a);
        area += b.cross(c).length() * 0.5;
      }
      areaByMat.set(name, (areaByMat.get(name) ?? 0) + area);
    }
    for (const [mat, area] of areaByMat) {
      const m = root.listMaterials().find((x) => x.getName() === mat);
      rows.push({ node: node.getName(), mat, area, doubleSided: m ? m.getDoubleSided() : false });
    }
  }
  for (const c of node.listChildren()) walk(c, world);
}
for (const n of scene.listChildren()) walk(n, new THREE.Matrix4());

rows.sort((x, y) => y.area - x.area);
for (const r of rows) {
  if (r.doubleSided) console.log(`${r.area.toFixed(1).padStart(8)} m2  ${r.mat.padEnd(20)} ${r.node}`);
}
const total = rows.filter((r) => r.doubleSided).reduce((s, r) => s + r.area, 0);
console.log('TOTAL double-sided area', total.toFixed(2), 'm2; scene bounds', JSON.stringify(getBounds(scene).min.map(v => +v.toFixed(2))));
