import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const file = process.argv[2];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(file);
const root = doc.getRoot();

const rows = [];
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const prims = mesh.listPrimitives();
  let tris = 0;
  for (const p of prims) {
    const idx = p.getIndices();
    const count = idx ? idx.getCount() : p.getAttribute('POSITION').getCount();
    tris += Math.floor(count / 3);
  }
  const mats = [...new Set(prims.map((p) => p.getMaterial()?.getName() ?? '(none)'))];
  const parent = node.getParentNode();
  rows.push({
    name: node.getName(),
    parent: parent?.getName() ?? '(scene)',
    prims: prims.length,
    tris,
    mats,
    translation: node.getTranslation().map((v) => +v.toFixed(2)),
    scale: node.getScale().map((v) => +v.toFixed(2)),
  });
}
rows.sort((a, b) => b.prims - a.prims || b.tris - a.tris);
console.log('meshNodes', rows.length, 'totalPrims', rows.reduce((s, r) => s + r.prims, 0), 'totalTris', rows.reduce((s, r) => s + r.tris, 0));
for (const r of rows) console.log(JSON.stringify(r));
console.log('--- materials ---');
for (const m of root.listMaterials()) {
  console.log(JSON.stringify({ name: m.getName(), doubleSided: m.getDoubleSided(), alphaMode: m.getAlphaMode(), baseColor: m.getBaseColorFactor().map((v) => +v.toFixed(2)) }));
}
console.log('--- scene nodes top ---');
for (const n of root.listScenes()[0].listChildren()) console.log(JSON.stringify({ name: n.getName(), children: n.listChildren().length, mesh: !!n.getMesh() }));
