import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();

console.log('SCENES', root.listScenes().map(s => s.getName()));
const scene = root.getDefaultScene() || root.listScenes()[0];
console.log('DEFAULT SCENE:', scene.getName());
for (const n of scene.listChildren()) {
  console.log('scene child:', n.getName(), 'T', n.getTranslation(), 'R', n.getRotation(), 'S', n.getScale());
}

function walk(node, depth = 0) {
  const mesh = node.getMesh();
  const t = node.getTranslation(), s = node.getScale(), r = node.getRotation();
  const nonIdentity = t.some(v => Math.abs(v) > 1e-6) || s.some(v => Math.abs(v - 1) > 1e-6) || r.some(v => Math.abs(v) > 1e-6);
  if (depth < 6 && (mesh || nonIdentity || node.listChildren().length === 0)) {
    console.log('  '.repeat(depth) + node.getName() +
      (mesh ? ` [mesh:${mesh.getName()} prims=${mesh.listPrimitives().length}]` : '') +
      (nonIdentity ? ` T=${JSON.stringify(t.map(x => +x.toFixed(3)))} R=${JSON.stringify(r.map(x => +x.toFixed(3)))} S=${JSON.stringify(s.map(x => +x.toFixed(3)))}` : ''));
  }
  for (const c of node.listChildren()) walk(c, depth + 1);
}
for (const n of scene.listChildren()) walk(n);

console.log('\nMATERIALS:');
for (const m of root.listMaterials()) {
  const tex = [m.getBaseColorTexture(), m.getMetallicRoughnessTexture(), m.getNormalTexture(), m.getEmissiveTexture()].filter(Boolean).length;
  console.log(`- ${m.getName()} alphaMode=${m.getAlphaMode()} alphaCutoff=${m.getAlphaCutoff()} doubleSided=${m.getDoubleSided()} baseColor=${m.getBaseColorFactor().map(x => +x.toFixed(3))} metal=${m.getMetallicFactor()} rough=${m.getRoughnessFactor()} textures=${tex}`);
}
