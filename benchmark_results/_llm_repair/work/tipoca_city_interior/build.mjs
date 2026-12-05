import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';

const [src, dst, ...flags] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const root = doc.getRoot();
const scene = root.getDefaultScene() || root.listScenes()[0];
const buffer = root.listBuffers()[0];

const has = (name) => flags.some((f) => f === name || f.startsWith(name + '='));
const value = (name, fallback) => {
  const hit = flags.find((f) => f.startsWith(name + '='));
  return hit ? hit.slice(name.length + 1) : fallback;
};

const before = getBounds(scene);
console.log('before minY', before.min[1].toFixed(4), 'maxY', before.max[1].toFixed(4));

if (has('--ground')) {
  const rootNode = scene.listChildren()[0];
  const dy = -before.min[1];
  const t = rootNode.getTranslation();
  rootNode.setTranslation([t[0], t[1] + dy, t[2]]);
  console.log(`translated ${rootNode.getName()} by +${dy.toFixed(4)} Y`);
}

const alphaNames = value('--alpha', '').split(',').filter(Boolean);
for (const name of alphaNames) {
  const mat = root.listMaterials().find((m) => m.getName() === name);
  if (!mat) throw new Error('material not found: ' + name);
  mat.setAlphaMode('OPAQUE');
  mat.setAlphaCutoff(0.5);
  console.log('set opaque:', name);
}

const singleNames = value('--single', '').split(',').filter(Boolean);
for (const name of singleNames) {
  const mat = root.listMaterials().find((m) => m.getName() === name);
  if (!mat) throw new Error('material not found: ' + name);
  mat.setDoubleSided(false);
  console.log('single-sided:', name);
}

// Add a reversed, offset backing layer for vertical faces of the given materials,
// giving single-layer walls real thickness and correct outward-facing normals.
if (has('--backing')) {
  const backingMats = new Set(value('--backing', '').split(',').filter(Boolean));
  const offset = Number(value('--offset', '0.1'));
  let addedTriangles = 0;

  // Map mesh -> node world matrix (first active node that uses it).
  const matrices = new Map();
  const walk = (node, parentMatrix) => {
    const world = new THREE.Matrix4().multiplyMatrices(parentMatrix, new THREE.Matrix4().compose(
      new THREE.Vector3().fromArray(node.getTranslation()),
      new THREE.Quaternion().fromArray(node.getRotation()),
      new THREE.Vector3().fromArray(node.getScale()),
    ));
    const mesh = node.getMesh();
    if (mesh && !matrices.has(mesh)) matrices.set(mesh, world);
    for (const child of node.listChildren()) walk(child, world);
  };
  for (const n of scene.listChildren()) walk(n, new THREE.Matrix4());

  for (const mesh of matrices.keys()) {
    const world = matrices.get(mesh);
    if (!world) continue;
    const inverse = world.clone().invert();
    const newPrimitives = [];
    for (const prim of mesh.listPrimitives()) {
      const material = prim.getMaterial();
      if (!material || !backingMats.has(material.getName())) continue;
      if (material.getDoubleSided()) continue;
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const idx = prim.getIndices();
      const count = idx ? idx.getCount() : pos.getCount();
      const verts = [];
      const norms = [];
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      const ab = new THREE.Vector3(), ac = new THREE.Vector3(), nrm = new THREE.Vector3();
      const localDir = new THREE.Vector3();
      for (let i = 0; i + 2 < count; i += 3) {
        const ia = idx ? idx.getScalar(i) : i;
        const ib = idx ? idx.getScalar(i + 1) : i + 1;
        const ic = idx ? idx.getScalar(i + 2) : i + 2;
        a.fromArray(pos.getElement(ia, [])).applyMatrix4(world);
        b.fromArray(pos.getElement(ib, [])).applyMatrix4(world);
        c.fromArray(pos.getElement(ic, [])).applyMatrix4(world);
        ab.subVectors(b, a); ac.subVectors(c, a);
        nrm.crossVectors(ab, ac);
        const area = nrm.length() * 0.5;
        if (!Number.isFinite(area) || area <= 1e-8) continue;
        nrm.normalize();
        if (Math.abs(nrm.y) >= 0.35) continue; // only vertical faces need backing
        localDir.copy(nrm).negate().applyMatrix4(new THREE.Matrix4().extractRotation(inverse)).normalize();
        const la = new THREE.Vector3().fromArray(pos.getElement(ia, []));
        const lb = new THREE.Vector3().fromArray(pos.getElement(ib, []));
        const lc = new THREE.Vector3().fromArray(pos.getElement(ic, []));
        // reversed winding, pushed behind the original surface
        for (const v of [la, lc, lb]) {
          verts.push(v.x + localDir.x * offset, v.y + localDir.y * offset, v.z + localDir.z * offset);
        }
        const ln = localDir.clone().applyMatrix4(new THREE.Matrix4().extractRotation(world)).normalize();
        for (let k = 0; k < 3; k++) norms.push(ln.x, ln.y, ln.z);
        addedTriangles += 1;
      }
      if (verts.length === 0) continue;
      const posAcc = doc.createAccessor(`${material.getName()}_backing_pos`)
        .setType('VEC3').setArray(new Float32Array(verts)).setBuffer(buffer);
      const nrmAcc = doc.createAccessor(`${material.getName()}_backing_nrm`)
        .setType('VEC3').setArray(new Float32Array(norms)).setBuffer(buffer);
      const replacement = doc.createPrimitive()
        .setAttribute('POSITION', posAcc)
        .setAttribute('NORMAL', nrmAcc)
        .setMaterial(material);
      newPrimitives.push(replacement);
    }
    for (const p of newPrimitives) mesh.addPrimitive(p);
  }
  console.log(`backing: added ${addedTriangles} triangles for ${[...backingMats].join(',')} at ${offset} m`);
}

const after = getBounds(scene);
console.log('after minY', after.min[1].toFixed(4), 'maxY', after.max[1].toFixed(4), 'size', after.max.map((v, i) => (v - after.min[i]).toFixed(2)).join(' x '));

await io.write(dst, doc);
console.log('wrote', dst);
