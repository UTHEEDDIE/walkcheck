import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const file = process.argv[2];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(file);
const root = doc.getRoot();

console.log('scenes:', root.listScenes().map((s) => s.getName()));
for (const node of root.listNodes()) {
  console.log('NODE', JSON.stringify({
    name: node.getName(),
    mesh: node.getMesh()?.getName() ?? null,
    translation: node.getTranslation(),
    rotation: node.getRotation(),
    scale: node.getScale(),
    children: node.listChildren().map((c) => c.getName()),
  }));
}
for (const mesh of root.listMeshes()) {
  console.log('MESH', mesh.getName(), 'prims:', mesh.listPrimitives().length);
}
for (const mat of root.listMaterials()) {
  console.log('MATERIAL', mat.getName(), JSON.stringify({
    baseColorTexture: mat.getBaseColorTexture()?.getName() ?? null,
    normalTexture: mat.getNormalTexture()?.getName() ?? null,
    metallicRoughnessTexture: mat.getMetallicRoughnessTexture()?.getName() ?? null,
    emissiveTexture: mat.getEmissiveTexture()?.getName() ?? null,
    occlusionTexture: mat.getOcclusionTexture()?.getName() ?? null,
    baseColorFactor: mat.getBaseColorFactor(),
    metallic: mat.getMetallicFactor(),
    roughness: mat.getRoughnessFactor(),
    alphaMode: mat.getAlphaMode(),
    doubleSided: mat.getDoubleSided(),
  }));
}
for (const tex of root.listTextures()) {
  const img = tex.getImage();
  console.log('TEXTURE', JSON.stringify({
    name: tex.getName(),
    mime: tex.getMimeType(),
    bytes: img ? img.byteLength : 0,
    uri: tex.getURI() || null,
  }));
  for (const [slot, t] of Object.entries({
    baseColor: (m) => m.getBaseColorTexture(),
    normal: (m) => m.getNormalTexture(),
    metalRough: (m) => m.getMetallicRoughnessTexture(),
    emissive: (m) => m.getEmissiveTexture(),
    occlusion: (m) => m.getOcclusionTexture(),
  })) {
    const users = root.listMaterials().filter((m) => t(m) === tex).map((m) => m.getName());
    if (users.length) console.log('   slot', slot, '->', users);
  }
}
for (const t of root.listTextures()) {
  const info = t.getExtras();
  console.log('TEX_EXTRA', t.getName(), JSON.stringify(info));
}
