import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const [src, dst, ...flags] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const root = doc.getRoot();
const scene = root.getDefaultScene() || root.listScenes()[0];

const has = (name) => flags.includes(name);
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
  console.log(`translated ${rootNode.getName()} by +${dy.toFixed(4)} Y (root node in parent space)`);
}

if (has('--alpha')) {
  const names = value('--alpha', 'standardSurface5').split(',');
  for (const name of names) {
    const mat = root.listMaterials().find((m) => m.getName() === name);
    if (!mat) throw new Error('material not found: ' + name);
    mat.setAlphaMode('OPAQUE');
    mat.setAlphaCutoff(0.5);
    console.log('set opaque:', name);
  }
}

if (has('--single')) {
  const names = value('--single', 'standardSurface2,standardSurface3,standardSurface4,standardSurface5,standardSurface6,standardSurface7').split(',');
  for (const name of names) {
    const mat = root.listMaterials().find((m) => m.getName() === name);
    if (!mat) throw new Error('material not found: ' + name);
    mat.setDoubleSided(false);
    console.log('single-sided:', name);
  }
}

const after = getBounds(scene);
console.log('after minY', after.min[1].toFixed(4), 'maxY', after.max[1].toFixed(4), 'size', after.max.map((v, i) => (v - after.min[i]).toFixed(2)).join(' x '));

await io.write(dst, doc);
console.log('wrote', dst);
