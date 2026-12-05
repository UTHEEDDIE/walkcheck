import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();
const sets = new Map();
for (const prim of root.listMeshes().flatMap((m) => m.listPrimitives())) {
  const key = prim.listSemantics().join(',');
  sets.set(key, (sets.get(key) ?? 0) + 1);
}
console.log('attribute sets:', [...sets.entries()]);
console.log('extensions:', [...new Set(root.listExtensions().map((e) => e.extensionName))]);
for (const m of root.listMaterials()) {
  console.log(JSON.stringify({
    name: m.getName(),
    doubleSided: m.getDoubleSided(),
    baseColorTexture: !!m.getBaseColorTexture(),
    normalTexture: !!m.getNormalTexture(),
    emissive: m.getEmissiveFactor(),
    metallic: m.getMetallicFactor(),
    roughness: m.getRoughnessFactor(),
    alphaMode: m.getAlphaMode(),
  }));
}
