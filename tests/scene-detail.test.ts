import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { prepareSceneData, prepareSceneDataForLoader, type SceneDetail } from '../src/scene-detail.js';

const sourceDocument = {
  asset: { version: '2.0' },
  extensionsUsed: ['KHR_draco_mesh_compression'],
  extensionsRequired: ['KHR_draco_mesh_compression'],
  materials: [{
    name: 'paint',
    pbrMetallicRoughness: {
      baseColorFactor: [1, 1, 1, 1],
      baseColorTexture: { index: 0 },
      metallicRoughnessTexture: { index: 1 },
    },
    normalTexture: { index: 2 },
    emissiveTexture: { index: 3 },
    extensions: { KHR_materials_clearcoat: { clearcoatTexture: { index: 4 } } },
  }],
  textures: Array.from({ length: 5 }, (_, index) => ({ source: index })),
};

function glbFor(document: unknown): ArrayBuffer {
  const json = new TextEncoder().encode(JSON.stringify(document));
  const jsonLength = Math.ceil(json.length / 4) * 4;
  const output = new ArrayBuffer(20 + jsonLength);
  const view = new DataView(output);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, output.byteLength, true);
  view.setUint32(12, jsonLength, true);
  view.setUint32(16, 0x4e4f534a, true);
  const chunk = new Uint8Array(output, 20, jsonLength);
  chunk.fill(0x20);
  chunk.set(json);
  return output;
}

function documentFromGlb(buffer: ArrayBuffer): Record<string, unknown> {
  const view = new DataView(buffer);
  let offset = 12;
  while (offset + 8 <= buffer.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (length > buffer.byteLength - start) throw new Error('GLB chunk exceeds the file boundary.');
    if (type === 0x4e4f534a) {
      return JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, start, length)).trim()) as Record<string, unknown>;
    }
    offset = start + length;
  }
  throw new Error('GLB JSON chunk was not found.');
}

function materialFromGlb(buffer: ArrayBuffer): Record<string, any> {
  const document = documentFromGlb(buffer);
  return (document.materials as Record<string, any>[])[0]!;
}

describe('progressive scene detail', () => {
  it('geometry-only mode drops every material map but preserves geometry extensions and source bytes', () => {
    const source = glbFor(sourceDocument);
    const prepared = prepareSceneData(source, 'geometry') as ArrayBuffer;
    const sourceMaterial = materialFromGlb(source);
    const resultMaterial = materialFromGlb(prepared);
    expect(resultMaterial).toEqual({
      name: 'paint',
      pbrMetallicRoughness: { baseColorFactor: [0.68, 0.71, 0.74, 1], metallicFactor: 0, roughnessFactor: 1 },
      doubleSided: true,
    });
    expect(documentFromGlb(prepared).extensionsRequired).toEqual(['KHR_draco_mesh_compression']);
    expect(sourceMaterial.pbrMetallicRoughness.baseColorTexture).toEqual({ index: 0 });
    expect(prepared).not.toBe(source);
  });

  it('base-color mode keeps only the core base color map and removes normal, roughness, and extension maps', () => {
    const result = materialFromGlb(prepareSceneData(glbFor(sourceDocument), 'baseColor') as ArrayBuffer);
    expect(result.pbrMetallicRoughness.baseColorTexture).toEqual({ index: 0 });
    expect(result.pbrMetallicRoughness.metallicRoughnessTexture).toBeUndefined();
    expect(result.normalTexture).toBeUndefined();
    expect(result.emissiveTexture).toBeUndefined();
    expect(result.extensions.KHR_materials_clearcoat.clearcoatTexture).toBeUndefined();
    expect(result.pbrMetallicRoughness.metallicFactor).toBe(0);
    expect(result.pbrMetallicRoughness.roughnessFactor).toBe(1);
    expect(result.extensions.KHR_materials_unlit).toEqual({});
    expect(documentFromGlb(prepareSceneData(glbFor(sourceDocument), 'baseColor') as ArrayBuffer).extensionsUsed).toContain('KHR_materials_unlit');
  });

  it('uses preview materials for scenes whose primitives have no material assignments', () => {
    const source = glbFor({
      asset: { version: '2.0' },
      meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    });
    const geometry = documentFromGlb(prepareSceneData(source, 'geometry') as ArrayBuffer);
    const baseColor = documentFromGlb(prepareSceneData(source, 'baseColor') as ArrayBuffer);
    const full = documentFromGlb(prepareSceneData(source, 'full') as ArrayBuffer);
    const geometryMaterial = (geometry.materials as Record<string, any>[])[0]!;
    const baseColorMaterial = (baseColor.materials as Record<string, any>[])[0]!;
    const geometryPrimitive = (geometry.meshes as Record<string, any>[])[0]!.primitives[0];
    const baseColorPrimitive = (baseColor.meshes as Record<string, any>[])[0]!.primitives[0];
    const fullPrimitive = (full.meshes as Record<string, any>[])[0]!.primitives[0];

    expect(geometryMaterial.pbrMetallicRoughness.baseColorFactor).toEqual([0.68, 0.71, 0.74, 1]);
    expect(baseColorMaterial.extensions.KHR_materials_unlit).toEqual({});
    expect(geometryPrimitive.material).toBe(0);
    expect(baseColorPrimitive.material).toBe(0);
    expect(fullPrimitive.material).toBeUndefined();
  });

  it('produces distinct detail-mode payloads for every published demo scene', async () => {
    const demos = ['milk-truck', 'room-tight-door', 'street-blocked'];
    for (const demo of demos) {
      const html = await readFile(new URL(`../docs/demo/${demo}.html`, import.meta.url), 'utf8');
      const marker = 'window.walkcheckScene=';
      const sceneStart = html.indexOf(marker);
      expect(sceneStart, `${demo} embeds its GLB`).toBeGreaterThanOrEqual(0);
      const dataStart = sceneStart + marker.length;
      const dataEnd = html.indexOf(';', dataStart);
      expect(dataEnd, `${demo} terminates its embedded GLB value`).toBeGreaterThan(dataStart);
      const base64 = JSON.parse(html.slice(dataStart, dataEnd)) as string;
      const bytes = Buffer.from(base64, 'base64');
      const source = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      const views = (detail: SceneDetail): string => {
        const document = documentFromGlb(prepareSceneData(source, detail) as ArrayBuffer);
        const meshes = Array.isArray(document.meshes) ? document.meshes as Record<string, any>[] : [];
        return JSON.stringify({
          materials: document.materials ?? [],
          primitiveMaterials: meshes.flatMap((mesh) => Array.isArray(mesh.primitives)
            ? mesh.primitives.map((primitive: Record<string, unknown>) => primitive.material ?? null)
            : []),
        });
      };
      expect(views('geometry'), `${demo}: Geometry only differs from Base color`).not.toBe(views('baseColor'));
      expect(views('baseColor'), `${demo}: Base color differs from Full materials`).not.toBe(views('full'));
    }
  });

  it('temporarily prepares the retained GLB without duplicating the binary payload and restores every source byte', () => {
    const source = glbFor(sourceDocument);
    const originalBytes = new Uint8Array(source).slice();
    const prepared = prepareSceneDataForLoader(source, 'geometry');
    expect(prepared.data).toBe(source);
    expect(materialFromGlb(source).pbrMetallicRoughness.baseColorTexture).toBeUndefined();
    prepared.restore();
    prepared.restore();
    expect(new Uint8Array(source)).toEqual(originalBytes);
    expect(materialFromGlb(source).pbrMetallicRoughness.baseColorTexture).toEqual({ index: 0 });
  });

  it('applies the same texture contract to standalone glTF JSON and leaves full mode byte-for-byte unchanged', () => {
    for (const detail of ['geometry', 'baseColor'] satisfies SceneDetail[]) {
      const input = JSON.stringify(sourceDocument);
      const output = JSON.parse(prepareSceneData(input, detail) as string) as typeof sourceDocument;
      expect(output.materials[0]!.pbrMetallicRoughness.baseColorTexture).toEqual(detail === 'baseColor' ? { index: 0 } : undefined);
      expect(output.materials[0]!.normalTexture).toBeUndefined();
    }
    const input = JSON.stringify(sourceDocument);
    expect(prepareSceneData(input, 'full')).toBe(input);
  });

  it('rebuilds a GLB when the simplified material JSON is larger than the source chunk', () => {
    const source = glbFor({ asset: { version: '2.0' }, materials: [{}] });
    const loaderPrepared = prepareSceneDataForLoader(source, 'geometry');
    expect(loaderPrepared.data).not.toBe(source);
    expect(materialFromGlb(loaderPrepared.data as ArrayBuffer)).toMatchObject({ name: 'Material 1', doubleSided: true });
    expect(new DataView(source).getUint32(8, true)).toBe(source.byteLength);

    const prepared = prepareSceneData(source, 'geometry') as ArrayBuffer;
    expect(materialFromGlb(prepared)).toMatchObject({ name: 'Material 1', doubleSided: true });
  });

  it.each([
    ['empty buffer', new ArrayBuffer(0)],
    ['truncated GLB', new ArrayBuffer(20)],
  ])('reports malformed binary input (%s) instead of crashing silently', (_name, input) => {
    expect(() => prepareSceneData(input, 'geometry')).toThrow();
  });

  it('reports malformed JSON input', () => {
    expect(() => prepareSceneData('{bad json', 'baseColor')).toThrow(SyntaxError);
    expect(() => prepareSceneData('null', 'baseColor')).toThrow('Scene JSON must be an object.');
    expect(() => prepareSceneData(null, 'full')).toThrow('Scene data must be a string or ArrayBuffer.');
    expect(() => prepareSceneData(undefined, 'geometry')).toThrow('Scene data must be a string or ArrayBuffer.');
  });
});
