// Merge every mesh primitive that shares a material into one node per material.
// Bakes node world transforms into POSITION/NORMAL so the visual result is identical.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix3, Matrix4, Vector3 } from 'three';

const [, , input, output, ...flags] = process.argv;
const flagSet = new Set(flags);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const root = doc.getRoot();
const scene = root.getDefaultScene() ?? root.listScenes()[0];

const PARAPET = flagSet.has('--parapet');
const NO_DOUBLE = flagSet.has('--no-double');
// Structural roof decks/belts that are not gameplay floors: keep visible but
// exclude from the navigation mesh so cornices do not become walkable islands.
const DECOR_NODES = new Set(
  (process.argv.find((a) => a.startsWith('--decor=')) ?? '--decor=')
    .slice('--decor='.length)
    .split(',')
    .filter(Boolean),
);
// Materials that become single-sided; their vertical faces get real back faces.
const BACKFACE_MATERIALS = new Set(['Foundation', 'Walls', 'Window_B', 'Flower_Box_1', 'Window_N', 'Flower_Box_2', 'Stair', 'Window_onning', 'Trim', 'Roof1', 'Trim_detail', 'Air_condi']);

// ---------------------------------------------------------------- merge by material
const groups = new Map(); // material+bucket -> { material, decor, items: [{node, prim}] }
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  for (const prim of mesh.listPrimitives()) {
    const material = prim.getMaterial() ?? null;
    const decor = DECOR_NODES.has(node.getName());
    const key = `${material?.getName() ?? '(none)'}|${decor ? 'decor' : 'main'}`;
    if (!groups.has(key)) groups.set(key, { material, decor, items: [] });
    groups.get(key).items.push({ node, prim });
  }
}

const materialsById = new Map();
for (const [key, group] of groups) materialsById.set(key, group.material);

let mergedNodes = 0;
for (const [, group] of groups) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vertexCount = 0;
  for (const { node, prim } of group.items) {
    const world = new Matrix4().fromArray(node.getWorldMatrix());
    const normalMatrix = new Matrix3().getNormalMatrix(world);
    const posAccessor = prim.getAttribute('POSITION');
    if (!posAccessor) continue;
    const pos = posAccessor.getArray();
    const count = posAccessor.getCount();
    const p = new Vector3();
    for (let i = 0; i < count; i += 1) {
      p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(world);
      positions.push(p.x, p.y, p.z);
    }
    const nrmAccessor = prim.getAttribute('NORMAL');
    if (nrmAccessor) {
      const nrm = nrmAccessor.getArray();
      const n = new Vector3();
      for (let i = 0; i < count; i += 1) {
        n.set(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]).applyMatrix3(normalMatrix).normalize();
        normals.push(n.x, n.y, n.z);
      }
    }
    const uvAccessor = prim.getAttribute('TEXCOORD_0');
    if (uvAccessor) {
      const uv = uvAccessor.getArray();
      for (let i = 0; i < uvAccessor.getCount() * 2; i += 1) uvs.push(uv[i]);
    }
    const indexAccessor = prim.getIndices();
    if (indexAccessor) {
      const arr = indexAccessor.getArray();
      for (let i = 0; i < indexAccessor.getCount(); i += 1) indices.push(vertexCount + arr[i]);
    } else {
      for (let i = 0; i < count; i += 1) indices.push(vertexCount + i);
    }
    vertexCount += count;
  }
  if (positions.length === 0) continue;

  const material = group.material;
  const materialName = material?.getName() ?? 'unmaterialed';
  const outputName = group.decor ? `DECOR_${materialName}` : materialName;
  const buffer = root.listBuffers()[0] ?? doc.createBuffer();

  const verticalBackfaces = group.material && BACKFACE_MATERIALS.has(group.material.getName());
  if (verticalBackfaces) {
    // Give every vertical face a real back face 6 cm behind it (solidify).
    // This replaces double-sided rendering with single-sided geometry, which
    // keeps the outer look and gives the walls actual thickness.
    const thickness = 0.06;
    const extraPositions = [];
    const extraNormals = [];
    const extraIndices = [];
    const base = positions.length / 3;
    const a = new Vector3();
    const b = new Vector3();
    const c = new Vector3();
    const ab = new Vector3();
    const ac = new Vector3();
    let added = 0;
    for (let i = 0; i + 2 < indices.length; i += 3) {
      const ia = indices[i], ib = indices[i + 1], ic = indices[i + 2];
      a.set(positions[ia * 3], positions[ia * 3 + 1], positions[ia * 3 + 2]);
      b.set(positions[ib * 3], positions[ib * 3 + 1], positions[ib * 3 + 2]);
      c.set(positions[ic * 3], positions[ic * 3 + 1], positions[ic * 3 + 2]);
      const n = ab.copy(b).sub(a).cross(ac.copy(c).sub(a));
      if (n.lengthSq() < 1e-12) continue;
      n.normalize();
      if (Math.abs(n.y) >= 0.35) continue;
      const first = extraPositions.length / 3;
      for (const v of [a, c, b]) {
        extraPositions.push(v.x - n.x * thickness, v.y - n.y * thickness, v.z - n.z * thickness);
        extraNormals.push(-n.x, -n.y, -n.z);
      }
      extraIndices.push(base + first, base + first + 1, base + first + 2);
      added += 1;
    }
    if (added > 0) {
      positions.push(...extraPositions);
      normals.push(...extraNormals);
      indices.push(...extraIndices);
      // keep UVs aligned (unused for these back faces, but the accessor must match)
      const uvCount = uvs.length;
      if (uvCount > 0 && uvCount === (base * 2)) {
        for (let i = 0; i < extraPositions.length / 3; i += 1) uvs.push(0, 0);
      }
      console.log(`  solidify ${outputName}: +${added} back faces`);
    }
  }

  const posAcc = doc.createAccessor(`${outputName}_position`).setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer);
  const prim = doc.createPrimitive().setAttribute('POSITION', posAcc);
  if (normals.length === positions.length) {
    prim.setAttribute('NORMAL', doc.createAccessor(`${outputName}_normal`).setType('VEC3').setArray(new Float32Array(normals)).setBuffer(buffer));
  }
  if (uvs.length === (positions.length / 3) * 2) {
    prim.setAttribute('TEXCOORD_0', doc.createAccessor(`${outputName}_uv`).setType('VEC2').setArray(new Float32Array(uvs)).setBuffer(buffer));
  }
  const indexArray = vertexCount > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  prim.setIndices(doc.createAccessor(`${outputName}_index`).setType('SCALAR').setArray(indexArray).setBuffer(buffer));
  if (material) prim.setMaterial(material);

  const mesh = doc.createMesh(`${outputName}_mesh`).addPrimitive(prim);
  const node = doc.createNode(outputName).setMesh(mesh);
  scene.addChild(node);
  mergedNodes += 1;
  const triangles = indices.length / 3;
  console.log(`merged ${outputName.padEnd(20)} prims=${String(group.items.length).padStart(3)} tris=${String(triangles).padStart(5)} verts=${vertexCount}`);
}

// Remove every node that carried one of the merged meshes.
const newMeshes = new Set(root.listMeshes().filter((m) => m.getName().endsWith('_mesh')));
const oldMeshes = new Set();
for (const node of [...root.listNodes()]) {
  const mesh = node.getMesh();
  if (!mesh || newMeshes.has(mesh)) continue;
  oldMeshes.add(mesh);
  node.dispose();
}
for (const mesh of oldMeshes) mesh.dispose();
// Drop now-empty transform parents.
let removedParents = 0;
for (let pass = 0; pass < 5; pass += 1) {
  for (const node of [...root.listNodes()]) {
    if (node.getMesh() || node.listChildren().length > 0) continue;
    if (node.listParents().length === 0) continue;
    node.dispose();
    removedParents += 1;
  }
}
console.log(`removed empty parent nodes: ${removedParents}`);

// ---------------------------------------------------------------- optional fixes
if (NO_DOUBLE) {
  for (const material of root.listMaterials()) {
    const name = material.getName();
    if (['Door_texture', 'lambert1'].includes(name)) continue;
    material.setDoubleSided(false);
  }
  console.log('doubleSided disabled on structural/decor materials');
}

if (PARAPET) {
  // Roof guard wall on the top deck (pCube31_Trim slab top y = 5.82).
  const buffer = root.listBuffers()[0] ?? doc.createBuffer();
  const material = root.listMaterials().find((m) => m.getName() === 'Walls');
  const y0 = 5.82;
  const height = 1.15;
  const t = 0.16;
  const x0 = -2.40, x1 = 2.21, z0 = -3.36, z1 = 1.25;
  const boxes = [
    { name: 'PARAPET_south', x0, x1, z0: z1 - t, z1 },
    { name: 'PARAPET_north', x0, x1, z0, z1: z0 + t },
    { name: 'PARAPET_west', x0, x1: x0 + t, z0: z0 + t, z1: z1 - t },
    { name: 'PARAPET_east', x0: x1 - t, x1, z0: z0 + t, z1: z1 - t },
  ];
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const quad = (a, b, c, d, n) => {
    const base = positions.length / 3;
    const u = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const v = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const scale = 0.5;
    for (const [point, uv] of [[a, [0, v * scale]], [b, [u * scale, v * scale]], [c, [u * scale, 0]], [d, [0, 0]]]) {
      positions.push(point[0], point[1], point[2]);
      normals.push(n[0], n[1], n[2]);
      uvs.push(uv[0], uv[1]);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (const box of boxes) {
    const { x0: bx0, x1: bx1, z0: bz0, z1: bz1 } = box;
    const top = y0 + height;
    quad([bx0, top, bz1], [bx1, top, bz1], [bx1, top, bz0], [bx0, top, bz0], [0, 1, 0]);        // top
    quad([bx0, y0, bz1], [bx1, y0, bz1], [bx1, top, bz1], [bx0, top, bz1], [0, 0, 1]);          // +Z
    quad([bx1, y0, bz0], [bx0, y0, bz0], [bx0, top, bz0], [bx1, top, bz0], [0, 0, -1]);         // -Z
    quad([bx1, y0, bz1], [bx1, y0, bz0], [bx1, top, bz0], [bx1, top, bz1], [1, 0, 0]);          // +X
    quad([bx0, y0, bz0], [bx0, y0, bz1], [bx0, top, bz1], [bx0, top, bz0], [-1, 0, 0]);         // -X
  }
  const posAcc = doc.createAccessor('parapet_position').setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer);
  const nrmAcc = doc.createAccessor('parapet_normal').setType('VEC3').setArray(new Float32Array(normals)).setBuffer(buffer);
  const uvAcc = doc.createAccessor('parapet_uv').setType('VEC2').setArray(new Float32Array(uvs)).setBuffer(buffer);
  const idxAcc = doc.createAccessor('parapet_index').setType('SCALAR').setArray(new Uint16Array(indices)).setBuffer(buffer);
  const prim = doc.createPrimitive().setAttribute('POSITION', posAcc).setAttribute('NORMAL', nrmAcc).setAttribute('TEXCOORD_0', uvAcc).setIndices(idxAcc);
  if (material) prim.setMaterial(material);
  const mesh = doc.createMesh('PARAPET_mesh').addPrimitive(prim);
  const node = doc.createNode('PARAPET_roof_guard').setMesh(mesh);
  scene.addChild(node);
  console.log('parapet added');
}

await io.write(output, doc);
console.log(`wrote ${output}`);
