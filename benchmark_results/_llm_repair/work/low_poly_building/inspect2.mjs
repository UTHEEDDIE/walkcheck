import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const file = process.argv[2];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(file);
const root = doc.getRoot();

const names = new Map();
const meshes = new Map();
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const n = node.getName();
  names.set(n, (names.get(n) ?? 0) + 1);
  meshes.set(mesh.uuid, (meshes.get(mesh.uuid) ?? 0) + 1);
}
console.log('uniqueMeshNames', names.size, 'uniqueMeshes', root.listMeshes().length, 'meshRefs', [...meshes.values()].reduce((a, b) => a + b, 0));
console.log('name counts (desc):');
for (const [n, c] of [...names.entries()].sort((a, b) => b[1] - a[1])) console.log(c, n);

console.log('--- top hierarchy ---');
function walk(node, depth) {
  if (depth > 2) return;
  const mesh = node.getMesh();
  console.log('  '.repeat(depth) + (node.getName() || '(unnamed)') + (mesh ? ' [mesh]' : '') + ` children=${node.listChildren().length} t=[${node.getTranslation().map(v=>+v.toFixed(2))}]`);
  for (const c of node.listChildren()) walk(c, depth + 1);
}
for (const n of root.listScenes()[0].listChildren()) walk(n, 0);

console.log('--- mesh primitive counts ---');
for (const m of root.listMeshes()) {
  const prims = m.listPrimitives();
  console.log(m.getName(), 'prims', prims.length, 'mats', [...new Set(prims.map(p=>p.getMaterial()?.getName()))].join(','));
}
