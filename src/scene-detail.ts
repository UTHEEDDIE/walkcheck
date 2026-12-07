export type SceneDetail = 'geometry' | 'baseColor' | 'full';

const GLB_MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const UNLIT_EXTENSION = 'KHR_materials_unlit';

function addFallbackMaterial(
  root: Record<string, unknown>,
  materials: unknown[],
  material: Record<string, unknown>,
): void {
  const meshes = Array.isArray(root.meshes) ? root.meshes : [];
  const unassignedPrimitives: Record<string, unknown>[] = [];
  for (const mesh of meshes) {
    if (!mesh || typeof mesh !== 'object') continue;
    const primitives = (mesh as Record<string, unknown>).primitives;
    if (!Array.isArray(primitives)) continue;
    for (const primitive of primitives) {
      if (!primitive || typeof primitive !== 'object') continue;
      const record = primitive as Record<string, unknown>;
      if (typeof record.material !== 'number') unassignedPrimitives.push(record);
    }
  }
  if (unassignedPrimitives.length === 0) return;

  const materialIndex = materials.length;
  materials.push(material);
  root.materials = materials;
  for (const primitive of unassignedPrimitives) primitive.material = materialIndex;
}

function markMaterialsUnlit(root: Record<string, unknown>, materials: unknown[]): void {
  let foundMaterial = false;
  for (const material of materials) {
    if (!material || typeof material !== 'object' || Array.isArray(material)) continue;
    const record = material as Record<string, unknown>;
    const extensions = record.extensions && typeof record.extensions === 'object' && !Array.isArray(record.extensions)
      ? record.extensions as Record<string, unknown>
      : {};
    record.extensions = { ...extensions, [UNLIT_EXTENSION]: {} };
    foundMaterial = true;
  }
  if (!foundMaterial) return;

  const extensionsUsed = Array.isArray(root.extensionsUsed) ? root.extensionsUsed : [];
  if (!extensionsUsed.includes(UNLIT_EXTENSION)) root.extensionsUsed = [...extensionsUsed, UNLIT_EXTENSION];
}

function simplifyMaterials(root: Record<string, unknown>, detail: SceneDetail): void {
  if (detail === 'full') return;
  const materials = Array.isArray(root.materials) ? root.materials : [];
  if (detail === 'geometry') {
    root.materials = materials.map((entry, index) => {
      const material = entry && typeof entry === 'object' ? entry as Record<string, unknown> : {};
      const replacement: Record<string, unknown> = {
        name: typeof material.name === 'string' ? material.name : `Material ${index + 1}`,
        pbrMetallicRoughness: { baseColorFactor: [0.68, 0.71, 0.74, 1], metallicFactor: 0, roughnessFactor: 1 },
        doubleSided: true,
      };
      return replacement;
    });
    addFallbackMaterial(root, root.materials as unknown[], {
      name: 'Geometry',
      pbrMetallicRoughness: { baseColorFactor: [0.68, 0.71, 0.74, 1], metallicFactor: 0, roughnessFactor: 1 },
      doubleSided: true,
    });
    return;
  }

  const stripTextures = (value: unknown, path: string[]): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach((item) => stripTextures(item, path));
      return;
    }
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      const keepBaseColor = key === 'baseColorTexture' && path.length === 1 && path[0] === 'pbrMetallicRoughness';
      if (/Texture$/.test(key) && !keepBaseColor) {
        delete (value as Record<string, unknown>)[key];
      } else {
        stripTextures(child, [...path, key]);
      }
    }
  };
  stripTextures(root.materials, []);
  for (const material of materials) {
    if (!material || typeof material !== 'object') continue;
    const record = material as Record<string, unknown>;
    const pbr = record.pbrMetallicRoughness;
    if (pbr && typeof pbr === 'object') {
      const pbrRecord = pbr as Record<string, unknown>;
      pbrRecord.metallicFactor = 0;
      pbrRecord.roughnessFactor = 1;
    }
    record.emissiveFactor = [0, 0, 0];
  }
  addFallbackMaterial(root, materials, {
    name: 'Base color',
    pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1 },
  });
  markMaterialsUnlit(root, materials);
}

class JsonChunkOverflowError extends Error {}

function encodedJson(root: Record<string, unknown>, originalChunkLength: number): Uint8Array {
  const encoder = new TextEncoder();
  const json = encoder.encode(JSON.stringify(root));
  const paddedLength = Math.ceil(json.length / 4) * 4;
  if (paddedLength > originalChunkLength) throw new JsonChunkOverflowError('Modified scene JSON does not fit the original GLB chunk.');
  const padded = new Uint8Array(originalChunkLength);
  padded.fill(0x20);
  padded.set(json);
  return padded;
}

function encodedJsonChunk(root: Record<string, unknown>): Uint8Array {
  const json = new TextEncoder().encode(JSON.stringify(root));
  const padded = new Uint8Array(Math.max(4, Math.ceil(json.length / 4) * 4));
  padded.fill(0x20);
  padded.set(json);
  return padded;
}

function rebuildGlb(data: ArrayBuffer, detail: SceneDetail): ArrayBuffer {
  if (data.byteLength < 20) throw new Error('GLB is too small to contain a JSON chunk.');
  const view = new DataView(data);
  if (view.getUint32(0, true) !== GLB_MAGIC || view.getUint32(4, true) !== 2) throw new Error('Unsupported GLB header.');
  if (view.getUint32(8, true) !== data.byteLength) throw new Error('GLB length does not match its header.');
  const chunks: Array<{ type: number; bytes: Uint8Array }> = [];
  let offset = 12;
  let jsonSeen = false;
  while (offset + 8 <= data.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (length > data.byteLength - start) throw new Error('GLB chunk exceeds the file boundary.');
    if (type === JSON_CHUNK && !jsonSeen) {
      const document = JSON.parse(new TextDecoder().decode(new Uint8Array(data, start, length)).trim()) as unknown;
      if (!document || typeof document !== 'object' || Array.isArray(document)) throw new Error('GLB JSON chunk must contain an object.');
      simplifyMaterials(document as Record<string, unknown>, detail);
      chunks.push({ type, bytes: encodedJsonChunk(document as Record<string, unknown>) });
      jsonSeen = true;
    } else {
      const paddedLength = Math.max(0, Math.ceil(length / 4) * 4);
      const bytes = new Uint8Array(paddedLength);
      bytes.set(new Uint8Array(data, start, length));
      chunks.push({ type, bytes });
    }
    offset = start + length;
  }
  if (!jsonSeen) throw new Error('GLB JSON chunk was not found.');
  const totalLength = 12 + chunks.reduce((sum, chunk) => sum + 8 + chunk.bytes.length, 0);
  const output = new ArrayBuffer(totalLength);
  const outputView = new DataView(output);
  const bytes = new Uint8Array(output);
  outputView.setUint32(0, GLB_MAGIC, true);
  outputView.setUint32(4, 2, true);
  outputView.setUint32(8, totalLength, true);
  let writeOffset = 12;
  for (const chunk of chunks) {
    outputView.setUint32(writeOffset, chunk.bytes.length, true);
    outputView.setUint32(writeOffset + 4, chunk.type, true);
    bytes.set(chunk.bytes, writeOffset + 8);
    writeOffset += 8 + chunk.bytes.length;
  }
  return output;
}

function transformedGlbJson(data: ArrayBuffer, detail: SceneDetail): { offset: number; length: number; bytes: Uint8Array } {
  if (data.byteLength < 20) throw new Error('GLB is too small to contain a JSON chunk.');
  const view = new DataView(data);
  if (view.getUint32(0, true) !== GLB_MAGIC || view.getUint32(4, true) !== 2) throw new Error('Unsupported GLB header.');
  if (view.getUint32(8, true) !== data.byteLength) throw new Error('GLB length does not match its header.');
  let offset = 12;
  let jsonOffset = -1;
  let jsonLength = 0;
  while (offset + 8 <= data.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (length > data.byteLength - start) throw new Error('GLB chunk exceeds the file boundary.');
    if (type === JSON_CHUNK) {
      jsonOffset = start;
      jsonLength = length;
      break;
    }
    offset = start + length;
  }
  if (jsonOffset < 0) throw new Error('GLB JSON chunk was not found.');
  const jsonBytes = new Uint8Array(data, jsonOffset, jsonLength);
  let document: unknown;
  try {
    document = JSON.parse(new TextDecoder().decode(jsonBytes).trim());
  } catch (error) {
    throw new Error(`GLB JSON chunk is malformed: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!document || typeof document !== 'object' || Array.isArray(document)) throw new Error('GLB JSON chunk must contain an object.');
  simplifyMaterials(document as Record<string, unknown>, detail);
  return { offset: jsonOffset, length: jsonLength, bytes: encodedJson(document as Record<string, unknown>, jsonLength) };
}

/** Prepare a short-lived in-place payload; restore it immediately after GLTFLoader.parse returns. */
export function prepareSceneDataForLoader(data: ArrayBuffer | string, detail: SceneDetail): { data: ArrayBuffer | string; restore: () => void } {
  if (detail === 'full' || typeof data === 'string') return { data: prepareSceneData(data, detail), restore: () => undefined };
  let transformed: ReturnType<typeof transformedGlbJson>;
  try {
    transformed = transformedGlbJson(data, detail);
  } catch (error) {
    if (error instanceof JsonChunkOverflowError && data instanceof ArrayBuffer) {
      return { data: rebuildGlb(data, detail), restore: () => undefined };
    }
    throw error;
  }
  const chunk = new Uint8Array(data, transformed.offset, transformed.length);
  const original = chunk.slice();
  chunk.set(transformed.bytes);
  let restored = false;
  return {
    data,
    restore: () => {
      if (restored) return;
      chunk.set(original);
      restored = true;
    },
  };
}

/** Return a GLB/JSON payload with material maps removed for progressive viewing. */
export function prepareSceneData(data: ArrayBuffer | string | null | undefined, detail: SceneDetail): ArrayBuffer | string {
  if (typeof data !== 'string' && !(data instanceof ArrayBuffer)) throw new Error('Scene data must be a string or ArrayBuffer.');
  if (detail === 'full') return data;
  if (typeof data === 'string') {
    const document = JSON.parse(data) as Record<string, unknown>;
    if (!document || typeof document !== 'object' || Array.isArray(document)) throw new Error('Scene JSON must be an object.');
    simplifyMaterials(document, detail);
    return JSON.stringify(document);
  }
  try {
    const transformed = transformedGlbJson(data, detail);
    const result = data.slice(0);
    new Uint8Array(result, transformed.offset, transformed.length).set(transformed.bytes);
    return result;
  } catch (error) {
    if (error instanceof JsonChunkOverflowError) return rebuildGlb(data, detail);
    throw error;
  }
}
