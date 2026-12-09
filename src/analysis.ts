import { createHash } from 'node:crypto';
import { constants as bufferConstants } from 'node:buffer';
import { readFile, realpath, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { freemem } from 'node:os';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { getHeapStatistics } from 'node:v8';
import { BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Ray, Vector3 } from 'three';
import { GLB_BUFFER, NodeIO, type Accessor, type Document, type JSONDocument, type Material, type Node, type Primitive, type Texture } from '@gltf-transform/core';
import { ALL_EXTENSIONS, type MappingList } from '@gltf-transform/extensions';
import { MeshBVH } from 'three-mesh-bvh';
import validator from 'gltf-validator';
import type { ValidationOptions, ValidationResult } from 'gltf-validator';
import type { AgentAnalysisSummary, AnalysisReport, Finding, FindingRemediation, FindingTargets, LoadedProfile, PolicyProfile, SceneMetrics, WalkableMeshData } from './types.js';
import { analyzeWalkability } from './walkability.js';
import { decodedAccessorArray } from './accessors.js';
import { instanceCount, worldInstanceMatrices } from './instances.js';
import { canonicalAgentName, canonicalFinding } from './report-copy.js';
import { applyConfigToProfile } from './config.js';

import { DEFAULT_MAX_INPUT_MIB, MAX_CONFIGURED_INPUT_MIB } from './limits.js';
export { DEFAULT_MAX_INPUT_MIB, MAX_CONFIGURED_INPUT_MIB } from './limits.js';
const MIB = 1024 * 1024;
function positiveEnvNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
// Defaults stay conservative. CI/benchmark hosts with a noisy free-RAM signal
// can lower the safety margin explicitly; this never disables the guard.
const MEMORY_HEADROOM_BYTES = positiveEnvNumber('WALKCHECK_MEMORY_HEADROOM_MB', 384) * MIB;
const WORKING_SET_MULTIPLIER = positiveEnvNumber('WALKCHECK_WORKING_SET_MULTIPLIER', 3);
const JSON_HEAP_HEADROOM_BYTES = 128 * MIB;
const JSON_HEAP_MULTIPLIER = 8;
const MAX_TEXTURE_BYTES = 32 * 1024 * 1024;
const TEXTURE_MIP_FACTOR = 1.33;
const GLB_MAGIC = 0x46546c67;
const GLB_JSON_CHUNK = 0x4e4f534a;
const GLB_BIN_CHUNK = 0x004e4942;
const MAX_GLB_BYTES = 0xffffffff;
const MAX_GPU_INSTANCES = 250_000;
const DOUBLE_SIDED_AREA_M2 = 2;
const UV_CLAMP_TOLERANCE = 1e-3;
const UV_ANOMALY_LIMIT = 100;
const requireFromHere = createRequire(import.meta.url);
let dracoDecoderPromise: Promise<unknown> | null = null;
let meshoptDecoderPromise: Promise<unknown> | null = null;

function needsDecoder(extensionsUsed: readonly string[] | undefined, ...names: string[]): boolean {
  if (!extensionsUsed) return true;
  return names.some((name) => extensionsUsed.includes(name));
}

export async function decoderDependencies(extensionsUsed?: readonly string[]): Promise<Record<string, unknown>> {
  const dependencies: Record<string, unknown> = {};
  if (needsDecoder(extensionsUsed, 'KHR_draco_mesh_compression')) {
    dracoDecoderPromise ??= (async () => {
      const draco3d = requireFromHere('draco3d') as { createDecoderModule: () => Promise<unknown> };
      return draco3d.createDecoderModule();
    })();
    try {
      dependencies['draco3d.decoder'] = await dracoDecoderPromise;
    } catch {
      // The reader will report a specific missing-dependency error only when a
      // Draco-compressed asset actually needs the decoder.
      dracoDecoderPromise = null;
    }
  }
  if (needsDecoder(extensionsUsed, 'EXT_meshopt_compression', 'KHR_meshopt_compression')) {
    meshoptDecoderPromise ??= (async () => {
      const { MeshoptDecoder } = await import('meshoptimizer');
      await MeshoptDecoder.ready;
      return MeshoptDecoder;
    })();
    try {
      dependencies['meshopt.decoder'] = await meshoptDecoderPromise;
    } catch {
      // Same for meshopt compression.
      meshoptDecoderPromise = null;
    }
  }
  return dependencies;
}

interface PreflightResult {
  json: Record<string, unknown>;
  externalResources: Map<string, Buffer>;
  glbBinary?: Buffer;
}

export interface AnalysisOptions {
  /** Maximum combined size of the scene and its unique referenced resources. */
  maxInputMiB?: number;
  /** Project-level profile/layer/budget overrides. */
  config?: import('./config.js').ProjectConfig | null;
}

function configuredLimitBytes(options: AnalysisOptions): number {
  const value = options.maxInputMiB ?? DEFAULT_MAX_INPUT_MIB;
  if (!Number.isInteger(value) || value < 1 || value > MAX_CONFIGURED_INPUT_MIB) {
    throw new Error(`--max-input-mib must be a whole number from 1 to ${MAX_CONFIGURED_INPUT_MIB}.`);
  }
  return value * MIB;
}

function processAvailableMemoryBytes(): number {
  let available: number | undefined;
  try {
    const value = typeof process.availableMemory === 'function' ? process.availableMemory() : 0;
    if (Number.isFinite(value) && value > 0) available = value;
  } catch { /* Fall back to the OS memory APIs when libuv cannot report available memory. */ }
  let constrainedRemaining: number | undefined;
  try {
    const constrained = typeof process.constrainedMemory === 'function' ? process.constrainedMemory() : 0;
    if (Number.isFinite(constrained) && constrained > 0) {
      constrainedRemaining = Math.max(0, constrained - process.memoryUsage().rss);
    }
  } catch { /* A zero or unavailable OS constraint means there is no process-specific cap to subtract. */ }
  if (available !== undefined && constrainedRemaining !== undefined) {
    return Math.min(available, constrainedRemaining);
  }
  if (available !== undefined) return available;
  if (constrainedRemaining !== undefined) return constrainedRemaining;
  return freemem();
}

function estimatedAdditionalMemoryBytes(inputBytes: number, retainedInputBytes = 0): number {
  return Math.max(0, inputBytes * WORKING_SET_MULTIPLIER - retainedInputBytes) + MEMORY_HEADROOM_BYTES;
}

function assertMemoryBudget(inputBytes: number, retainedInputBytes = 0): void {
  const availableBytes = processAvailableMemoryBytes();
  const estimatedAdditionalBytes = estimatedAdditionalMemoryBytes(inputBytes, retainedInputBytes);
  if (estimatedAdditionalBytes > availableBytes) {
    throw new Error(
      `Insufficient process-available memory for safe analysis: input ${Math.ceil(inputBytes / MIB)} MiB, ` +
      `already retained ${Math.ceil(retainedInputBytes / MIB)} MiB, available ${Math.floor(availableBytes / MIB)} MiB, ` +
      `estimated additional working set ${Math.ceil(estimatedAdditionalBytes / MIB)} MiB.`,
    );
  }
}

function assertJsonHeapBudget(jsonBytes: number): void {
  if (jsonBytes > bufferConstants.MAX_STRING_LENGTH) {
    throw new Error(`JSON chunk is too large for Node.js to parse as a string (${Math.ceil(jsonBytes / MIB)} MiB). Use external .bin resources or split the glTF data.`);
  }
  const heap = getHeapStatistics();
  const availableHeapBytes = Math.max(0, heap.heap_size_limit - heap.used_heap_size);
  const estimatedHeapBytes = jsonBytes * JSON_HEAP_MULTIPLIER + JSON_HEAP_HEADROOM_BYTES;
  if (estimatedHeapBytes > availableHeapBytes) {
    throw new Error(
      `Not enough JavaScript heap for glTF JSON metadata: JSON ${Math.ceil(jsonBytes / MIB)} MiB, ` +
      `available heap ${Math.floor(availableHeapBytes / MIB)} MiB, estimated requirement ${Math.ceil(estimatedHeapBytes / MIB)} MiB. ` +
      'For large scenes use binary .bin buffers or GLB with compact JSON and retry.',
    );
  }
}

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function makeFinding(
  ruleId: string,
  layer: Finding['layer'],
  severity: Finding['severity'],
  measured: number | string,
  limit: number | string,
  message: string,
  hint: string,
  targets?: FindingTargets,
): Finding {
  return { ruleId, layer, severity, measured, limit, message, hint, ...(targets ? { targets } : {}) };
}

function roundedMetrics(metrics: SceneMetrics): SceneMetrics {
  return {
    ...metrics,
    textureVramMB: round(metrics.textureVramMB),
    ...(metrics.textureVramRawMB === undefined ? {} : { textureVramRawMB: round(metrics.textureVramRawMB) }),
    geometryVramMB: round(metrics.geometryVramMB),
    estimatedVramMB: round(metrics.estimatedVramMB),
    boundsMeters: {
      min: metrics.boundsMeters.min.map(round) as [number, number, number],
      max: metrics.boundsMeters.max.map(round) as [number, number, number],
      size: metrics.boundsMeters.size.map(round) as [number, number, number],
    },
    ...(metrics.textureBreakdown
      ? { textureBreakdown: metrics.textureBreakdown.map((texture) => ({
        ...texture,
        rgba8MB: round(texture.rgba8MB),
        compressedApproxMB: round(texture.compressedApproxMB),
      })) }
      : {}),
  };
}

function makeReport(
  source: string,
  loaded: LoadedProfile,
  sourceSha256: string | null,
  findings: Finding[],
  metrics: SceneMetrics | null,
  stoppedAt?: 'L0',
  walkableMesh?: WalkableMeshData,
  agentResults: AgentAnalysisSummary[] = [],
  sourceResources?: Array<{ uri: string; sha256: string; size: number }>,
  inputLimitMiB = DEFAULT_MAX_INPUT_MIB,
): AnalysisReport {
  const verdict = findings.some((finding) => finding.severity === 'ERROR')
    ? 'REJECT'
    : findings.some((finding) => finding.severity === 'WARN')
      ? 'WARN'
      : 'PASS';
  return {
    version: '0.1.0',
    verdict,
    source,
    sourceSha256,
    inputLimitMiB,
    ...(sourceResources ? { sourceResources } : {}),
    profile: loaded.profile.id,
    profileName: /[\u0400-\u04ff]/.test(loaded.profile.name) ? loaded.profile.id : loaded.profile.name,
    profileSha256: loaded.sha256,
    assetType: loaded.profile.assetType,
    checksPerformed: stoppedAt
      ? ['L0']
      : ['L0',
        ...(loaded.profile.checks.performance ? ['L1' as const] : []),
        ...(loaded.profile.checks.scale || loaded.profile.checks.pivot ? ['L2' as const] : []),
        ...(loaded.profile.checks.walkability ? ['L3' as const, 'L4' as const] : [])],
    profileBounds: loaded.profile.boundsMeters,
    profileBudgets: loaded.profile.budgets,
    metrics: metrics ? roundedMetrics(metrics) : null,
    findings: [...findings]
      .map((finding, index) => ({ finding, index }))
      .sort((a, b) => {
        const rank = { ERROR: 0, WARN: 1, INFO: 2 } as const;
        return rank[a.finding.severity] - rank[b.finding.severity] || a.index - b.index;
      })
      .map(({ finding }) => canonicalFinding(finding)),
    agentResults: agentResults.map((agent) => ({ ...agent, name: canonicalAgentName(agent) })),
    ...(stoppedAt ? { stoppedAt } : {}),
    ...(walkableMesh ? { walkableMesh } : {}),
  };
}

function l0Stop(source: string, loaded: LoadedProfile, sourceSha256: string | null, finding: Finding, inputLimitMiB = DEFAULT_MAX_INPUT_MIB): AnalysisReport {
  return makeReport(source, loaded, sourceSha256, [finding], null, 'L0', undefined, [], undefined, inputLimitMiB);
}

function activeSceneNodes(document: Document): Node[] {
  const root = document.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0] ?? null;
  const roots = scene
    ? scene.listChildren()
    : root.listNodes().filter((node) => node.getParentNode() === null);
  const nodes = new Set<Node>();
  for (const node of roots) node.traverse((child) => nodes.add(child));
  return [...nodes];
}

function bytesAsBuffer(bytes: Uint8Array): Buffer {
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function validatorObjectType(pointer: string | undefined): string {
  const parts = pointer?.replace(/^#?\//, '').split('/') ?? [];
  if (parts[0] === 'meshes' && parts[2] === 'primitives') {
    const attributeIndex = parts.indexOf('attributes');
    if (attributeIndex >= 0 && parts[attributeIndex + 1]) return `${parts[attributeIndex + 1]} accessors`;
    if (parts.includes('indices')) return 'primitive index accessors';
  }
  const rootType = parts[0] || 'unclassified glTF objects';
  return rootType.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
}

function parseGlb(bytes: Buffer): { json: Record<string, unknown>; binary?: Buffer } {
  if (bytes.length < 20 || bytes.readUInt32LE(0) !== GLB_MAGIC) throw new Error('Invalid GLB header.');
  if (bytes.readUInt32LE(4) !== 2) throw new Error('Only glTF 2.0 is supported.');
  if (bytes.readUInt32LE(8) !== bytes.length) throw new Error('GLB length does not match its header.');

  let offset = 12;
  let json: Record<string, unknown> | null = null;
  let binary: Buffer | undefined;
  while (offset + 8 <= bytes.length) {
    const chunkLength = bytes.readUInt32LE(offset);
    const chunkType = bytes.readUInt32LE(offset + 4);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkLength;
    if (chunkEnd > bytes.length) throw new Error('GLB contains an incomplete chunk.');
    if (chunkType === GLB_JSON_CHUNK) {
      assertJsonHeapBudget(chunkLength);
      const jsonText = bytes.subarray(chunkStart, chunkEnd).toString('utf8').replace(/[\u0000\u0020]+$/g, '');
      const parsed: unknown = JSON.parse(jsonText);
      const record = asRecord(parsed);
      if (!record) throw new Error('The glTF JSON root must be an object.');
      if (!json) json = record;
    } else if (chunkType === GLB_BIN_CHUNK) {
      binary = bytes.subarray(chunkStart, chunkEnd);
    }
    offset = chunkEnd;
  }
  if (!json) throw new Error('No JSON chunk found in GLB.');
  return { json, ...(binary ? { binary } : {}) };
}

function dataUriByteLength(uri: string): number {
  const comma = uri.indexOf(',');
  if (comma < 0) throw new Error('Invalid data URI.');
  const metadata = uri.slice(0, comma);
  const payload = uri.slice(comma + 1);
  if (/;base64/i.test(metadata)) {
    const cleanLength = payload.replace(/\s/g, '').length;
    const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor(cleanLength * 3 / 4) - padding);
  }
  let escapedBytes = 0;
  for (let index = 0; index + 2 < payload.length; index += 1) {
    if (payload[index] === '%' && /^[\da-f]{2}$/i.test(payload.slice(index + 1, index + 3))) {
      escapedBytes += 1;
      index += 2;
    }
  }
  return Math.max(0, Buffer.byteLength(payload) - escapedBytes * 2);
}

function withinDirectory(parent: string, candidate: string): boolean {
  const rel = relative(parent, candidate);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

async function inspectExternalResource(
  uri: string,
  sourceDirectory: string | undefined,
  sourceDirectoryReal: string | undefined,
): Promise<{ path: string; realPath: string; size: number }> {
  if (!sourceDirectory || !sourceDirectoryReal) throw new Error(`External resource requires a file next to the scene: ${uri}`);
  if (/^[a-z][a-z\d+.-]*:/i.test(uri) || uri.startsWith('/') || uri.startsWith('\\')) {
    throw new Error(`External or absolute resource URI is not allowed: ${uri}`);
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(uri.split(/[?#]/, 1)[0] ?? uri);
  } catch {
    throw new Error(`Resource URI has invalid percent encoding: ${uri}`);
  }
  if (!decoded) throw new Error(`Resource URI has no file path: ${uri}`);
  if (decoded.includes('\0')) throw new Error(`Resource URI contains a NUL character: ${uri}`);

  const path = resolve(sourceDirectory, decoded);
  if (!withinDirectory(sourceDirectory, path)) throw new Error(`Resource escapes the scene directory: ${uri}`);
  const realPath = await realpath(path);
  if (!withinDirectory(sourceDirectoryReal, realPath)) throw new Error(`Resource link escapes the scene directory: ${uri}`);
  const info = await stat(realPath);
  if (!info.isFile()) throw new Error(`Resource is not a file: ${uri}`);
  return { path, realPath, size: info.size };
}

function preflightFinding(error: unknown, format: 'glb' | 'gltf', byteLength: number, maxInputBytes: number): Finding {
  const message = error instanceof Error ? error.message : String(error);
  const make = (ruleId: string, measured: number | string, limit: number | string, label: string, hint: string): Finding =>
    makeFinding(ruleId, 'L0', 'ERROR', measured, limit, label, hint);
  if (/Invalid GLB header/i.test(message)) {
    return make(
      'L0_GLB_INVALID_HEADER', byteLength, '>= 20 bytes and magic "glTF" version 2',
      `The GLB header is invalid (${byteLength} bytes). An empty, truncated or non-GLB file has no parseable glTF JSON chunk.`,
      'Export the file again as GLB 2.0. For a malformed input, the independent Khronos validator reports GLB_UNEXPECTED_END_OF_HEADER or GLB_INVALID_MAGIC.',
    );
  }
  if (/Only glTF 2\.0/i.test(message)) {
    return make('L0_GLB_VERSION', 'glTF version in header', 2, 'Only glTF 2.0 GLB files are supported.', 'Re-export as glTF 2.0.');
  }
  if (/GLB length does not match/i.test(message)) {
    return make('L0_GLB_LENGTH_MISMATCH', byteLength, 'header length field', 'The GLB header length does not match the actual file size.', 'Truncated download or bad exporter; re-export and verify the file size.');
  }
  if (/incomplete chunk|No JSON chunk/i.test(message)) {
    return make('L0_GLB_CHUNK', byteLength, 'complete JSON and BIN chunks', `The GLB chunk structure is incomplete: ${message}`, 'Re-export the GLB; do not truncate the file.');
  }
  if (/JSON/i.test(message) && format === 'gltf') {
    return make('L0_GLTF_INVALID_JSON', byteLength, 'valid JSON object', `The .gltf JSON could not be parsed: ${message}`, 'Open the .gltf in a JSON editor and fix the syntax before re-exporting.');
  }
  if (/Texture .*exceeds the \d+-byte limit/i.test(message)) {
    const actual = message.match(/actual (\d+) bytes/i)?.[1];
    return make('L0_TEXTURE_BYTES_LIMIT', Number(actual ?? byteLength), MAX_TEXTURE_BYTES, `A texture exceeds the ${MAX_TEXTURE_BYTES}-byte safety limit.`, 'Downscale or recompress the listed texture; the measured field contains the actual byte size when the resource was read.');
  }
  if (/Too many texture images/i.test(message)) {
    return make('L0_TEXTURE_COUNT_LIMIT', Number(message.match(/(\d+)/)?.[1] ?? 0), 512, 'The scene declares too many texture images.', 'Pack textures into an atlas or split the scene.');
  }
  if (/Combined scene and resources exceed/i.test(message)) {
    return make('L0_COMBINED_BYTES_LIMIT', byteLength, maxInputBytes, 'The scene plus external resources exceed the configured combined size limit.', 'Reduce resource size or raise --max-input-mib only when the machine has enough memory.');
  }
  if (/JSON chunk is too large|Not enough JavaScript heap/i.test(message)) {
    return make('L0_JSON_HEAP_LIMIT', byteLength, 'available V8 heap', `The glTF JSON cannot fit the available JavaScript heap: ${message}`, 'Move geometry/textures to external binary resources, split the scene, or run on a machine with more memory.');
  }
  if (/External resource|Resource URI|Resource escapes|Resource link escapes|Resource is not a file/i.test(message)) {
    return make('L0_RESOURCE_PATH', message, 'local resource inside the scene directory', `A referenced resource is not safe or readable: ${message}`, 'Keep all .bin and texture files beside the .gltf and use relative paths.');
  }
  return make(
    'L0_RESOURCE_PREFLIGHT', message,
    `scene and resources <= ${maxInputBytes} bytes, texture <= ${MAX_TEXTURE_BYTES} bytes, local resources inside the scene directory`,
    `The safety preflight stopped scene reading: ${message}`,
    'Keep resources beside the scene, within limits, and inside the scene directory.',
  );
}

async function preflight(
  bytes: Buffer,
  format: 'glb' | 'gltf',
  maxInputBytes: number,
  sourceDirectory?: string,
): Promise<PreflightResult> {
  let glbBinary: Buffer | undefined;
  const json = format === 'glb'
    ? (() => {
        const parsed = parseGlb(bytes);
        glbBinary = parsed.binary;
        return parsed.json;
      })()
    : (() => {
        assertJsonHeapBudget(bytes.byteLength);
        const parsed: unknown = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
        const record = asRecord(parsed);
        if (!record) throw new Error('The glTF JSON root must be an object.');
        return record;
      })();

  const sourceDirectoryReal = sourceDirectory ? await realpath(sourceDirectory) : undefined;
  const images = asArray(json.images).map(asRecord);
  if (images.length > 512) throw new Error(`Too many texture images: ${images.length} (limit 512).`);

  const externalResources = new Map<string, Buffer>();
  const externalRealPaths = new Map<string, number>();
  const externalBuffersByPath = new Map<string, Buffer>();
  let totalResourceBytes = bytes.byteLength;
  let decodedInlineResourceBytes = 0;

  const loadUri = async (uri: string, isImage: boolean): Promise<number> => {
    if (/^data:/i.test(uri)) {
      const size = dataUriByteLength(uri);
      if (isImage && size > MAX_TEXTURE_BYTES) throw new Error(`Texture in data URI exceeds the ${MAX_TEXTURE_BYTES}-byte limit (actual ${size} bytes).`);
      decodedInlineResourceBytes += size;
      assertMemoryBudget(totalResourceBytes + decodedInlineResourceBytes, totalResourceBytes);
      return 0;
    }

    const alreadyLoaded = externalResources.get(uri);
    if (alreadyLoaded) {
      if (isImage && alreadyLoaded.byteLength > MAX_TEXTURE_BYTES) {
        throw new Error(`Texture ${uri} exceeds the ${MAX_TEXTURE_BYTES}-byte limit (actual ${alreadyLoaded.byteLength} bytes).`);
      }
      return 0;
    }

    const inspected = await inspectExternalResource(uri, sourceDirectory, sourceDirectoryReal);
    if (isImage && inspected.size > MAX_TEXTURE_BYTES) {
      throw new Error(`Texture ${uri} exceeds the ${MAX_TEXTURE_BYTES}-byte limit (actual ${inspected.size} bytes).`);
    }
    const existing = externalRealPaths.get(inspected.realPath);
    if (existing !== undefined) {
      const cached = externalBuffersByPath.get(inspected.realPath);
      if (cached) externalResources.set(uri, cached);
      return 0;
    }
    if (totalResourceBytes + inspected.size > maxInputBytes) {
      throw new Error(`Combined scene and resources exceed the configured ${Math.floor(maxInputBytes / MIB)} MiB limit.`);
    }
    assertMemoryBudget(totalResourceBytes + decodedInlineResourceBytes + inspected.size, totalResourceBytes);
    const resourceBytes = await readFile(inspected.realPath);
    externalResources.set(uri, resourceBytes);
    externalBuffersByPath.set(inspected.realPath, resourceBytes);
    externalRealPaths.set(inspected.realPath, resourceBytes.byteLength);
    totalResourceBytes += resourceBytes.byteLength;
    return 0;
  };

  for (const item of asArray(json.buffers).map(asRecord)) {
    const uri = item?.uri;
    if (typeof uri === 'string') totalResourceBytes += await loadUri(uri, false);
  }

  for (const image of images) {
    if (!image) continue;
    const uri = image.uri;
    if (typeof uri === 'string') {
      totalResourceBytes += await loadUri(uri, true);
      continue;
    }
    const bufferViewIndex = image.bufferView;
    if (typeof bufferViewIndex === 'number') {
      const bufferViews = asArray(json.bufferViews).map(asRecord);
      const bufferView = bufferViews[bufferViewIndex];
      const byteLength = bufferView?.byteLength;
      if (typeof byteLength === 'number' && byteLength > MAX_TEXTURE_BYTES) {
        throw new Error(`Texture in bufferView exceeds the ${MAX_TEXTURE_BYTES}-byte limit (actual ${byteLength} bytes).`);
      }
    }
  }

  if (totalResourceBytes > maxInputBytes) {
    throw new Error(`Combined scene and resources exceed the configured ${Math.floor(maxInputBytes / MIB)} MiB limit.`);
  }
  assertMemoryBudget(totalResourceBytes + decodedInlineResourceBytes, totalResourceBytes);

  return { json, externalResources, ...(glbBinary ? { glbBinary } : {}) };
}

function validatorFindings(result: ValidationResult, json: Record<string, unknown>, profile: PolicyProfile): Finding[] {
  const instancingAccessorPointers = new Set<string>();
  const markerNodeNames = new Set([
    'PIVOT_ROOT',
    ...(profile.pivotNodeName ? [profile.pivotNodeName] : []),
    ...(profile.connectors?.points.map((point) => point.nodeName) ?? []),
  ]);
  for (const prefix of ['SPAWN_', 'ZONE_', 'CONNECTOR_']) markerNodeNames.add(prefix);
  const markerNodePointers = new Set<string>();
  for (const [nodeIndex, node] of asArray(json.nodes).map(asRecord).entries()) {
    const nodeName = node?.name;
    if (typeof nodeName === 'string'
      && (markerNodeNames.has(nodeName) || ['SPAWN_', 'ZONE_', 'CONNECTOR_'].some((prefix) => nodeName.startsWith(prefix)))) {
      markerNodePointers.add(`/nodes/${nodeIndex}`);
    }
    const extensions = asRecord(node?.extensions);
    const instancing = asRecord(extensions?.EXT_mesh_gpu_instancing);
    const attributes = asRecord(instancing?.attributes);
    for (const index of Object.values(attributes ?? {})) {
      if (typeof index === 'number' && Number.isInteger(index) && index >= 0) {
        instancingAccessorPointers.add(`/accessors/${index}`);
      }
    }
  }

  const ordered: Array<{ index: number; finding: Finding }> = [];
  const repeatGroups = new Map<string, {
    index: number;
    finding: Finding;
    count: number;
    pointers: Set<string>;
    objectTypes: Map<string, number>;
  }>();
  for (const [index, issue] of result.issues.messages.entries()) {
    if (issue.code === 'UNUSED_OBJECT' && issue.pointer && instancingAccessorPointers.has(issue.pointer)) continue;
    if (issue.code === 'NODE_EMPTY' && issue.pointer && markerNodePointers.has(issue.pointer)) continue;
    // gltfpack uses meshoptimizer compression; the Khronos validator reports
    // this as unsupported even though Walkcheck decodes it before analysis.
    // The same applies to Draco: the validator does not decode compressed
    // primitives (Khronos issue #241), while Walkcheck does via draco3d.
    if (issue.code === 'UNSUPPORTED_EXTENSION' && /'(?:EXT|KHR)_meshopt_compression|KHR_draco_mesh_compression'/.test(issue.message)) continue;
    const severity: Finding['severity'] = issue.severity === 0
      ? 'ERROR'
      : issue.severity === 1 || issue.code === 'UNSUPPORTED_EXTENSION'
        ? 'WARN'
        : 'INFO';
    const finding = makeFinding(
      `GLTF_${issue.code}`,
      'L0',
      severity,
      issue.code,
      'valid glTF 2.0 structure',
      issue.message,
      issue.pointer ? `Open ${issue.pointer} in the glTF JSON and review this validator finding.` : 'Review this finding with the glTF validator.',
    );
    const key = JSON.stringify([issue.code, severity, issue.message]);
    const group = repeatGroups.get(key);
    if (group) {
      group.count += 1;
      if (issue.pointer) group.pointers.add(issue.pointer);
      if (issue.code === 'UNUSED_OBJECT') {
        const objectType = validatorObjectType(issue.pointer);
        group.objectTypes.set(objectType, (group.objectTypes.get(objectType) ?? 0) + 1);
      }
    } else {
      const pointers = new Set<string>(issue.pointer ? [issue.pointer] : []);
      const objectTypes = new Map<string, number>();
      if (issue.code === 'UNUSED_OBJECT') {
        objectTypes.set(validatorObjectType(issue.pointer), 1);
      }
      repeatGroups.set(key, { index, finding, count: 1, pointers, objectTypes });
    }
  }
  for (const group of repeatGroups.values()) {
    if (group.count > 1) {
      group.finding.measured = group.count;
      if (group.finding.ruleId === 'GLTF_UNUSED_OBJECT') {
        const typeSummary = [...group.objectTypes.entries()]
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .map(([type, count]) => `${type} ×${count}`)
          .join(', ');
        group.finding.message = `The glTF validator reported ${group.count} unused object(s): ${typeSummary || 'unclassified objects'}.`;
        const examples = [...group.pointers].slice(0, 5);
        group.finding.hint = `Examples in the glTF JSON: ${examples.join(', ') || 'no pointers provided'}. Remove objects only after checking references and extensions.`;
      } else {
        group.finding.message = `${group.finding.message} (repeated ${group.count} times).`;
        group.finding.hint = `Review up to five affected glTF JSON paths: ${[...group.pointers].slice(0, 5).join(', ') || 'no pointers provided'}.`;
      }
    }
    ordered.push({ index: group.index, finding: group.finding });
  }
  return ordered.sort((a, b) => a.index - b.index).map(({ finding }) => finding);
}

export async function analyzeSceneFile(
  scenePath: string,
  profileInput?: string,
  options: AnalysisOptions = {},
): Promise<AnalysisReport> {
  const { DEFAULT_PROFILE } = await import('./profile.js');
  const selectedProfile = profileInput ?? DEFAULT_PROFILE;
  const maxInputMiB = options.maxInputMiB ?? DEFAULT_MAX_INPUT_MIB;
  const maxInputBytes = configuredLimitBytes(options);
  const { loadProfile } = await import('./profile.js');
  const loaded = await loadProfile(selectedProfile);
  applyConfigToProfile(loaded.profile, options.config ?? null);
  const absolutePath = resolve(scenePath);
  const sourceName = absolutePath.split(/[\\/]/).at(-1) ?? scenePath;
  const extension = extname(absolutePath).toLowerCase();

  if (extension !== '.glb' && extension !== '.gltf') {
    return l0Stop(sourceName, loaded, null, makeFinding(
      'L0_UNSUPPORTED_FORMAT', 'L0', 'ERROR', extension || '(no extension)', '.glb or .gltf',
      'Only .glb and .gltf files are supported.', 'Export the scene as glTF 2.0.',
    ), maxInputMiB);
  }

  let fileInfo;
  try {
    fileInfo = await stat(absolutePath);
  } catch {
    return l0Stop(sourceName, loaded, null, makeFinding(
      'L0_INPUT_UNREADABLE', 'L0', 'ERROR', scenePath, 'existing .glb or .gltf file',
      'The scene file could not be opened.', 'Check the path and file permissions.',
    ), maxInputMiB);
  }

  if (!fileInfo.isFile()) {
    return l0Stop(sourceName, loaded, null, makeFinding(
      'L0_INPUT_NOT_FILE', 'L0', 'ERROR', scenePath, 'scene file',
      'The supplied path is not a file.', 'Provide a .glb or .gltf path.',
    ), maxInputMiB);
  }
  if (extension === '.glb' && fileInfo.size > MAX_GLB_BYTES) {
    return l0Stop(sourceName, loaded, null, makeFinding(
      'L0_GLB_FORMAT_SIZE_LIMIT', 'L0', 'ERROR', fileInfo.size, MAX_GLB_BYTES,
      'GLB cannot exceed 4 GiB because of its 32-bit length field. Use .gltf with external .bin files and textures for larger sets.',
      'Export as .gltf and keep geometry and textures as separate files next to the scene.',
    ), maxInputMiB);
  }
  if (extension === '.gltf' && fileInfo.size > bufferConstants.MAX_STRING_LENGTH) {
    return l0Stop(sourceName, loaded, null, makeFinding(
      'L0_GLTF_JSON_STRING_LIMIT', 'L0', 'ERROR', fileInfo.size, bufferConstants.MAX_STRING_LENGTH,
      'The glTF JSON exceeds the Node.js maximum string length and will not be loaded. Move geometry and textures to external files.',
      'Export .gltf with external binary resources instead of large data URIs.',
    ), maxInputMiB);
  }
  if (fileInfo.size > maxInputBytes) {
    return l0Stop(sourceName, loaded, null, makeFinding(
      'L0_FILE_TOO_LARGE', 'L0', 'ERROR', fileInfo.size, maxInputBytes,
      `The file exceeds the configured ${Math.floor(maxInputBytes / MIB)} MiB limit and will not be read.`, 'Increase the scene limit only when the computer has enough free memory.',
    ), maxInputMiB);
  }
  const availableMemoryBytes = processAvailableMemoryBytes();
  try {
    assertMemoryBudget(fileInfo.size);
  } catch (error) {
    return l0Stop(sourceName, loaded, null, makeFinding(
      'L0_MEMORY_BUDGET', 'L0', 'ERROR',
      Math.ceil(estimatedAdditionalMemoryBytes(fileInfo.size) / MIB), Math.floor(availableMemoryBytes / MIB),
      error instanceof Error ? error.message : String(error),
      'Close other applications or reduce the actual scene data; lowering the input limit does not create memory.',
    ), maxInputMiB);
  }

  let bytes: Buffer;
  try {
    bytes = await readFile(absolutePath);
  } catch {
    return l0Stop(sourceName, loaded, null, makeFinding(
      'L0_INPUT_UNREADABLE', 'L0', 'ERROR', scenePath, 'readable .glb or .gltf file',
      'The scene file could not be read.', 'Check the path and file permissions.',
    ), maxInputMiB);
  }
  return analyzeSceneBytes(bytes, sourceName, loaded, dirname(absolutePath), options);
}

export async function analyzeSceneBytes(
  bytes: Uint8Array,
  sourceName: string,
  loaded: LoadedProfile,
  sourceDirectory?: string,
  analysisOptions: AnalysisOptions = {},
): Promise<AnalysisReport> {
  const maxInputMiB = analysisOptions.maxInputMiB ?? DEFAULT_MAX_INPUT_MIB;
  const maxInputBytes = configuredLimitBytes(analysisOptions);
  const stop = (sourceSha256: string | null, finding: Finding): AnalysisReport => l0Stop(sourceName, loaded, sourceSha256, finding, maxInputMiB);
  if (!(bytes instanceof Uint8Array)) {
    return stop(null, makeFinding(
      'L0_INPUT_MALFORMED', 'L0', 'ERROR', String(bytes), 'Uint8Array input',
      'Scene data must be provided as a Uint8Array.', 'Pass the .glb or .gltf file bytes without converting them to a string.',
    ));
  }
  const extension = extname(sourceName).toLowerCase();
  if (extension !== '.glb' && extension !== '.gltf') {
    return stop(sha256(bytes), makeFinding(
      'L0_UNSUPPORTED_FORMAT', 'L0', 'ERROR', extension || '(no extension)', '.glb or .gltf',
      'Only .glb and .gltf files are supported.', 'Export the scene as glTF 2.0.',
    ));
  }
  if (extension === '.gltf' && bytes.byteLength > bufferConstants.MAX_STRING_LENGTH) {
    return stop(null, makeFinding(
      'L0_GLTF_JSON_STRING_LIMIT', 'L0', 'ERROR', bytes.byteLength, bufferConstants.MAX_STRING_LENGTH,
      'The glTF JSON exceeds the Node.js maximum string length and will not be parsed. Move geometry and textures to external files.',
      'Export .gltf with external binary resources instead of large data URIs.',
    ));
  }
  if (bytes.byteLength > maxInputBytes) {
    return stop(null, makeFinding(
      'L0_FILE_TOO_LARGE', 'L0', 'ERROR', bytes.byteLength, maxInputBytes,
      `The file exceeds the configured ${Math.floor(maxInputBytes / MIB)} MiB limit and will not be parsed.`, 'Increase the scene limit only when the computer has enough free memory.',
    ));
  }
  const availableMemoryBytes = processAvailableMemoryBytes();
  try {
    assertMemoryBudget(bytes.byteLength, bytes.byteLength);
  } catch (error) {
    return stop(sha256(bytes), makeFinding(
      'L0_MEMORY_BUDGET', 'L0', 'ERROR',
      Math.ceil(estimatedAdditionalMemoryBytes(bytes.byteLength, bytes.byteLength) / MIB), Math.floor(availableMemoryBytes / MIB),
      error instanceof Error ? error.message : String(error),
      'Close other applications or reduce the actual scene data; lowering the input limit does not create memory.',
    ));
  }
  const sourceHash = sha256(bytes);

  const format = extension === '.glb' ? 'glb' : 'gltf';
  const sourceBuffer = bytesAsBuffer(bytes);
  if (format === 'glb' && bytes.byteLength > MAX_GLB_BYTES) {
    return stop(sourceHash, makeFinding(
      'L0_GLB_FORMAT_SIZE_LIMIT', 'L0', 'ERROR', bytes.byteLength, MAX_GLB_BYTES,
      'GLB cannot exceed 4 GiB because of its 32-bit length field. Use .gltf with external .bin files and textures for larger sets.',
      'Export as .gltf and keep geometry and textures as separate files next to the scene.',
    ));
  }
  let checked: PreflightResult;
  try {
    checked = await preflight(sourceBuffer, format, maxInputBytes, sourceDirectory);
  } catch (error) {
    return stop(sourceHash, preflightFinding(error, format, sourceBuffer.byteLength, maxInputBytes));
  }

  let validation: ValidationResult;
  const options: ValidationOptions = {
    uri: sourceName,
    format,
    writeTimestamp: false,
    maxIssues: 1000,
    ...(checked.externalResources.size > 0
      ? { externalResourceFunction: async (uri: string) => {
          const resource = checked.externalResources.get(uri);
          if (!resource) throw new Error(`Resource did not pass the safety preflight: ${uri}`);
          return resource;
        } }
      : {}),
  };
  try {
    validation = await validator.validateBytes(sourceBuffer, options);
  } catch (error) {
    return stop(sourceHash, makeFinding(
      'L0_VALIDATOR_FAILED', 'L0', 'ERROR', error instanceof Error ? error.message : String(error),
      'successful glTF Validator check', 'The structural validator could not parse the file.',
      'Check that the file was exported as valid glTF 2.0.',
    ));
  }

  const findings = validatorFindings(validation, checked.json, loaded.profile);
  const sourceResources = [...checked.externalResources.entries()].map(([uri, resource]) => ({
    uri,
    sha256: sha256(resource),
    size: resource.byteLength,
  }));
  if (validation.issues.numErrors > 0 || findings.some((finding) => finding.severity === 'ERROR')) {
    if (validation.issues.numErrors > 0 && !findings.some((finding) => finding.severity === 'ERROR')) {
      findings.push(makeFinding(
        'L0_GLTF_VALIDATION_ERRORS', 'L0', 'ERROR', validation.issues.numErrors, 0,
        'Khronos Validator reported structural errors that were not included in the message list.',
        'Run glTF Validator with the full issue list and fix every reported violation.',
      ));
    }
    return makeReport(sourceName, loaded, sourceHash, findings, null, 'L0', undefined, [], sourceResources, maxInputMiB);
  }

  let document: Document;
  try {
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
    const declaredExtensions = [
      ...asArray(checked.json.extensionsUsed),
      ...asArray(checked.json.extensionsRequired),
    ].filter((value): value is string => typeof value === 'string');
    io.registerDependencies(await decoderDependencies(declaredExtensions));
    const resources = Object.fromEntries(
      [...checked.externalResources].map(([uri, resource]) => [uri, resource as unknown as Uint8Array<ArrayBuffer>]),
    );
    if (checked.glbBinary) resources[GLB_BUFFER] = checked.glbBinary as unknown as Uint8Array<ArrayBuffer>;
    const jsonDocument: JSONDocument = {
      json: checked.json as unknown as JSONDocument['json'],
      resources,
    };
    document = await io.readJSON(jsonDocument);
  } catch (error) {
    findings.push(makeFinding(
      'L0_GLTF_TRANSFORM_READ', 'L0', 'ERROR', error instanceof Error ? error.message : String(error),
      'file readable by glTF Transform', 'The glTF scene could not be loaded after spec validation.',
      'Check external resource links and re-export the scene.',
    ));
    return makeReport(sourceName, loaded, sourceHash, findings, null, 'L0', undefined, [], sourceResources, maxInputMiB);
  }

  let totalInstances = 0;
  for (const node of activeSceneNodes(document)) {
    if (node.getMesh()) totalInstances += instanceCount(node);
    if (totalInstances > MAX_GPU_INSTANCES) break;
  }
  if (totalInstances > MAX_GPU_INSTANCES) {
    findings.push(makeFinding(
      'L0_INSTANCE_LIMIT', 'L0', 'ERROR', totalInstances, MAX_GPU_INSTANCES,
      'The active scene contains too many GPU instances for a bounded analysis.',
      'Reduce instancing density, split the scene into sectors, or analyze a representative section.',
    ));
    return makeReport(sourceName, loaded, sourceHash, findings, null, 'L0', undefined, [], sourceResources, maxInputMiB);
  }

  const metrics = collectMetrics(document, findings, loaded.profile.checks.performance, loaded.profile);
  if (loaded.profile.checks.performance) checkBudgets(metrics, loaded.profile, findings);
  if (loaded.profile.checks.performance || loaded.profile.checks.scale) {
    checkMaterialAndGeometryHealth(
      document,
      findings,
      loaded.profile.checks.performance,
      loaded.profile.checks.scale,
    );
    if (loaded.profile.checks.performance) checkOrphans(document, findings);
  }
  if (loaded.profile.checks.scale) {
    checkDeformedGeometry(document, findings);
    checkBounds(document, metrics, loaded.profile, findings);
    checkNegativeScale(document, findings);
    checkGodotSuffixes(document, findings);
  }
  if (loaded.profile.checks.connectors) checkConnectorPositions(document, loaded.profile, findings);

  const agentResults: AgentAnalysisSummary[] = [];
  if (loaded.profile.checks.walkability) {
    checkSingleSidedWalls(document, findings);
    const pedestrian = loaded.profile.agents.find((agent) => agent.type === 'pedestrian');
    const orderedAgents = pedestrian
      ? [pedestrian, ...loaded.profile.agents.filter((agent) => agent.id !== pedestrian.id)]
      : loaded.profile.agents;
    const sharedRules = new Set(['L4_TAGS_MISSING', 'L4_REQUIRED_NODES_MISSING', 'L4_REQUIRED_NODE_START_MISSING']);
    let sharedSurfaceResult: ReturnType<typeof analyzeWalkability>['surfaceResult'] | undefined;
    for (const [index, agent] of orderedAgents.entries()) {
      const agentProfile: PolicyProfile = {
        ...loaded.profile,
        agent: {
          radius: agent.radius,
          height: agent.height,
          maxStepHeight: agent.maxStepHeight,
          maxSlopeDeg: agent.maxSlopeDeg,
          minDoorWidth: agent.minPassageWidth,
          navmesh: agent.navmesh,
        },
        voxel: agent.voxel,
      };
      const agentFindings: Finding[] = [];
      const result = analyzeWalkability(document, agentProfile, metrics, agentFindings, {
        ...(sharedSurfaceResult ? { surfaceResult: sharedSurfaceResult } : {}),
        reportSurfaceFindings: index === 0,
        agentId: agent.id,
      });
      if (agent.type === 'vehicle') {
        agentFindings.push({
          ruleId: 'L4_VEHICLE_CIRCULAR_APPROXIMATION',
          layer: 'L4',
          severity: 'INFO',
          measured: agent.radius * 2,
          limit: 'navmesh agent diameter',
          agentId: agent.id,
          message: 'The vehicle is checked as a circular width projection; body length, turning dynamics and suspension are not simulated.',
          hint: 'Use this for preliminary clearance and route connectivity; validate the full box and turning radius in the game engine.',
        });
      }
      if (index === 0) sharedSurfaceResult = result.surfaceResult;
      for (const item of agentFindings) {
        if (index > 0 && sharedRules.has(item.ruleId)) continue;
        if (item.layer === 'L4' && !sharedRules.has(item.ruleId)) item.agentId = agent.id;
        if (item.layer === 'L3') item.agentId = orderedAgents[0].id;
        findings.push(item);
      }
      agentResults.push({ id: agent.id, name: agent.name, type: agent.type, metrics: result.metrics, walkableMesh: result.mesh });
    }
    const primary = agentResults[0];
    if (primary) Object.assign(metrics, primary.metrics);
  }
  enrichFindingTargets(document, findings);
  attachRemediations(findings, metrics, loaded.profile);
  return makeReport(
    sourceName,
    loaded,
    sourceHash,
    findings,
    metrics,
    undefined,
    agentResults[0]?.walkableMesh,
    agentResults,
    sourceResources,
    maxInputMiB,
  );
}

function collectMetrics(document: Document, findings: Finding[], reportPerformanceFindings = true, profile?: PolicyProfile): SceneMetrics {
  const root = document.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0] ?? null;
  const roots = scene
    ? scene.listChildren()
    : root.listNodes().filter((node) => node.getParentNode() === null);
  const nodes = new Set<NonNullable<typeof roots[number]>>();
  for (const node of roots) node.traverse((child) => nodes.add(child));

  let triangles = 0;
  let drawCalls = 0;
  const materials = new Set<object>();
  const drawCallByNode = new Map<string, { nodeName: string; materials: Set<string>; primitives: number }>();
  const triangleByNode = new Map<string, { nodeName: string; triangles: number; primitives: number; instances: number }>();
  const materialPrimitiveCounts = new Map<string, number>();
  const textures = new Set<Texture>();
  const accessors = new Set<Accessor>();
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  let hasPositions = false;
  let invalidPositionCount = 0;
  const invalidPositionNodes = new Set<string>();

  for (const node of nodes) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const instances = instanceCount(node);
    for (const primitive of mesh.listPrimitives()) {
      const primitiveTriangles = countTriangles(primitive);
      drawCalls += 1;
      triangles += primitiveTriangles * instances;
      const nodeName = node.getName() || '(unnamed mesh node)';
      const materialName = primitive.getMaterial()?.getName() || '(default material)';
      const nodeDrawCalls = drawCallByNode.get(nodeName) ?? { nodeName, materials: new Set<string>(), primitives: 0 };
      nodeDrawCalls.primitives += 1;
      nodeDrawCalls.materials.add(materialName);
      drawCallByNode.set(nodeName, nodeDrawCalls);
      const nodeTriangles = triangleByNode.get(nodeName) ?? { nodeName, triangles: 0, primitives: 0, instances };
      nodeTriangles.triangles += primitiveTriangles * instances;
      nodeTriangles.primitives += 1;
      nodeTriangles.instances = Math.max(nodeTriangles.instances, instances);
      triangleByNode.set(nodeName, nodeTriangles);
      materialPrimitiveCounts.set(materialName, (materialPrimitiveCounts.get(materialName) ?? 0) + 1);
      const collectMaterial = (material: Material | null): void => {
        if (!material) return;
        materials.add(material);
        for (const texture of materialExtensionTextures(material)) textures.add(texture);
        for (const texture of [
          material.getBaseColorTexture(),
          material.getMetallicRoughnessTexture(),
          material.getNormalTexture(),
          material.getOcclusionTexture(),
          material.getEmissiveTexture(),
        ]) {
          if (texture) textures.add(texture);
        }
      };
      collectMaterial(primitive.getMaterial());
      const variants = primitive.getExtension<MappingList>('KHR_materials_variants');
      if (variants && 'listMappings' in variants) {
        for (const mapping of variants.listMappings()) collectMaterial(mapping.getMaterial());
      }
      for (const accessor of primitive.listAttributes()) accessors.add(accessor);
      const indices = primitive.getIndices();
      if (indices) accessors.add(indices);
      for (const target of primitive.listTargets()) {
        for (const semantic of ['POSITION', 'NORMAL', 'TANGENT']) {
          const targetAccessor = target.getAttribute(semantic);
          if (targetAccessor) accessors.add(targetAccessor);
        }
      }
      const instancing = node.getExtension('EXT_mesh_gpu_instancing');
      if (instancing && 'listAttributes' in instancing && typeof instancing.listAttributes === 'function') {
        for (const accessor of instancing.listAttributes()) accessors.add(accessor);
      }

      const positions = decodedAccessorArray(primitive.getAttribute('POSITION'));
      if (!positions) continue;
      hasPositions = true;
      for (const instanceMatrix of worldInstanceMatrices(node)) {
        const e = instanceMatrix.elements;
        for (let index = 0; index + 2 < positions.length; index += 3) {
          const x = Number(positions[index]);
          const y = Number(positions[index + 1]);
          const z = Number(positions[index + 2]);
          if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
            invalidPositionCount += 1;
            invalidPositionNodes.add(nodeName);
            continue;
          }
          const wx = e[0] * x + e[4] * y + e[8] * z + e[12];
          const wy = e[1] * x + e[5] * y + e[9] * z + e[13];
          const wz = e[2] * x + e[6] * y + e[10] * z + e[14];
          if (wx < min[0]) min[0] = wx;
          if (wy < min[1]) min[1] = wy;
          if (wz < min[2]) min[2] = wz;
          if (wx > max[0]) max[0] = wx;
          if (wy > max[1]) max[1] = wy;
          if (wz > max[2]) max[2] = wz;
        }
      }
    }
  }

  if (!hasPositions) {
    min.splice(0, 3, 0, 0, 0);
    max.splice(0, 3, 0, 0, 0);
  }

  let textureVramRawBytes = 0;
  let maxTextureSize = 0;
  const vramMode = profile?.budgets.vramMode ?? 'raw-rgba8';
  const compressionRatio = Math.max(1, profile?.budgets.textureCompressionRatio ?? (vramMode === 'compressed-engine' ? 4 : 1));
  const effectiveTextureDivisor = vramMode === 'compressed-engine' ? compressionRatio : 1;
  const textureBreakdown: NonNullable<SceneMetrics['textureBreakdown']> = [];
  const npotTextures: string[] = [];
  for (const texture of textures) {
    const size = texture.getSize();
    if (!size) {
      if (reportPerformanceFindings) findings.push(makeFinding(
        'L1_TEXTURE_SIZE_UNKNOWN', 'L1', 'WARN', texture.getURI() || '(embedded texture)',
        'known image dimensions', 'The texture size could not be determined, so its VRAM estimate is incomplete.',
        'Check the image format and compressed-texture glTF extension.',
      ));
      continue;
    }
    const width = Math.max(0, size[0]);
    const height = Math.max(0, size[1]);
    maxTextureSize = Math.max(maxTextureSize, width, height);
    const rgba8Bytes = width * height * 4 * TEXTURE_MIP_FACTOR;
    textureVramRawBytes += rgba8Bytes;
    const index = root.listTextures().indexOf(texture);
    const pow2 = (value: number): boolean => value > 0 && (value & (value - 1)) === 0;
    if (!pow2(width) || !pow2(height)) {
      npotTextures.push(`${texture.getName().trim() || texture.getURI() || `Texture ${index + 1}`} ${width}x${height}`);
    }
    textureBreakdown.push({
      index,
      name: texture.getName().trim() || texture.getURI() || `Texture ${index + 1}`,
      width,
      height,
      rgba8MB: megabytes(rgba8Bytes),
      compressedApproxMB: round(rgba8Bytes / compressionRatio / (1024 * 1024)),
    });
  }

  if (reportPerformanceFindings && npotTextures.length > 0) {
    findings.push(makeFinding(
      'L1_TEXTURE_NPOT', 'L1', 'WARN', npotTextures.length, 'power-of-two texture dimensions',
      'Some textures are not power-of-two; compressed GPU formats and mipmaps may be limited or padded.',
      'Resize to the next power of two when the engine/compression pipeline requires it.',
      { textureNames: npotTextures.slice(0, 10) },
    ));
  }
  const sceneMaxDimension = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  if (reportPerformanceFindings && maxTextureSize >= 2048 && Number.isFinite(sceneMaxDimension) && sceneMaxDimension > 0 && sceneMaxDimension < 2) {
    findings.push(makeFinding(
      'L1_TEXEL_DENSITY', 'L1', 'WARN', roundEvidence(maxTextureSize / sceneMaxDimension), 'px per meter',
      `A ${maxTextureSize}px texture is used on a ${round(sceneMaxDimension)}m object; texel density is likely wasted.`,
      'Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.',
      textureBreakdown.length > 0 ? { textureNames: textureBreakdown.slice(0, 5).map((texture) => `${texture.name} ${texture.width}x${texture.height}`) } : undefined,
    ));
  }

  if (invalidPositionCount > 0) {
    findings.push(makeFinding(
      'L0_INVALID_GEOMETRY', 'L0', 'ERROR', invalidPositionCount, 'finite position components',
      `Found ${invalidPositionCount} non-finite position component(s) in ${invalidPositionNodes.size} mesh node(s).`,
      'Repair NaN/Infinity vertices in Blender or regenerate the mesh before export.',
      { nodeNames: [...invalidPositionNodes].slice(0, 10) },
    ));
  }
  let geometryVramBytes = 0;
  for (const accessor of accessors) geometryVramBytes += accessor.getArray()?.byteLength ?? 0;
  const textureVramBytes = textureVramRawBytes / effectiveTextureDivisor;
  const textureVramMB = megabytes(textureVramBytes);
  const geometryVramMB = megabytes(geometryVramBytes);

  return {
    triangles,
    drawCalls,
    uniqueMaterials: materials.size,
    uniqueTextures: textures.size,
    maxTextureSize,
    textureVramMB,
    textureVramRawMB: megabytes(textureVramRawBytes),
    textureBreakdown: textureBreakdown.sort((a, b) => b.rgba8MB - a.rgba8MB || a.index - b.index).slice(0, 5),
    drawCallBreakdown: [...drawCallByNode.values()]
      .sort((a, b) => b.primitives - a.primitives || a.nodeName.localeCompare(b.nodeName))
      .slice(0, 10)
      .map((entry) => ({ nodeName: entry.nodeName, materialNames: [...entry.materials].sort(), primitives: entry.primitives })),
    drawCallMaterialBreakdown: [...materialPrimitiveCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([materialName, primitives]) => ({ materialName, primitives })),
    triangleBreakdown: [...triangleByNode.values()]
      .sort((a, b) => b.triangles - a.triangles || a.nodeName.localeCompare(b.nodeName))
      .slice(0, 10),
    geometryVramMB,
    estimatedVramMB: textureVramBytes / (1024 * 1024) + geometryVramBytes / (1024 * 1024),
    boundsMeters: {
      min: min as [number, number, number],
      max: max as [number, number, number],
      size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
    },
    activeNodes: nodes.size,
  };
}

function countTriangles(primitive: Primitive): number {
  const vertexCount = primitive.getIndices()?.getCount() ?? primitive.getAttribute('POSITION')?.getCount() ?? 0;
  switch (primitive.getMode()) {
    case 4:
      return Math.floor(vertexCount / 3);
    case 5:
    case 6:
      return Math.max(0, vertexCount - 2);
    default:
      return 0;
  }
}

function materialExtensionTextures(material: Material): Texture[] {
  const textures: Texture[] = [];
  for (const extension of material.listExtensions()) {
    for (let prototype: object | null = Object.getPrototypeOf(extension); prototype && prototype !== Object.prototype; prototype = Object.getPrototypeOf(prototype)) {
      for (const name of Object.getOwnPropertyNames(prototype)) {
        if (!/^get.+Texture$/.test(name)) continue;
        const getter = (extension as unknown as Record<string, unknown>)[name];
        if (typeof getter !== 'function') continue;
        let value: unknown;
        try {
          value = getter.call(extension);
        } catch {
          continue;
        }
        if (value && typeof value === 'object' && 'getSize' in value) textures.push(value as Texture);
      }
    }
  }
  return textures;
}

function megabytes(bytes: number): number {
  return round(bytes / (1024 * 1024));
}

function round(value: number): number {
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : 0;
}

/** Limit checks use raw values; keep enough precision to show why a finding fired. */
function roundEvidence(value: number): number {
  return Number.isFinite(value) ? Math.round(value * 10000) / 10000 : 0;
}

function checkNegativeScale(document: Document, findings: Finding[]): void {
  const negative: string[] = [];
  for (const node of activeSceneNodes(document)) {
    if (!node.getMesh()) continue;
    const determinant = new Matrix4().fromArray(node.getWorldMatrix()).determinant();
    if (Number.isFinite(determinant) && determinant < 0) negative.push(node.getName() || '(unnamed mesh node)');
  }
  if (negative.length === 0) return;
  findings.push(makeFinding(
    'L2_NEGATIVE_SCALE', 'L2', 'ERROR', negative.length, 'positive-determinant world matrix',
    `Found ${negative.length} mesh node(s) with a negative world-matrix determinant. Mirrored transforms invert normals and backface winding.`,
    'Apply the scale in Blender (Object > Apply > Scale), or remove the negative axis scale, then re-export.',
    { nodeNames: negative.slice(0, 10) },
  ));
}

/**
 * One cached scan per Primitive replaces repeated walks for shared meshes.
 * Positions, indices, UV range and degenerate triangles do not depend on the
 * node instance, so a mesh used by 40 nodes is decoded once. World-space
 * double-sided area still depends on each node matrix and is measured per node.
 */
interface PrimitiveHealth {
  triangles: number;
  positionsLoaded: boolean;
  positions: ArrayLike<number> | null;
  indices: ArrayLike<number> | undefined;
  missingUv?: boolean;
  uvOutside?: boolean;
  degenerate?: number;
}

function materialTextureInfos(material: Material): Array<{ getWrapS(): number; getWrapT(): number; getTexCoord?(): number }> {
  const infos: Array<{ getWrapS(): number; getWrapT(): number; getTexCoord?(): number }> = [
    material.getBaseColorTextureInfo(),
    material.getMetallicRoughnessTextureInfo(),
    material.getNormalTextureInfo(),
    material.getOcclusionTextureInfo(),
    material.getEmissiveTextureInfo(),
  ].filter((info): info is NonNullable<typeof info> => Boolean(info));
  for (const extension of material.listExtensions()) {
    for (let prototype: object | null = Object.getPrototypeOf(extension); prototype && prototype !== Object.prototype; prototype = Object.getPrototypeOf(prototype)) {
      for (const name of Object.getOwnPropertyNames(prototype)) {
        if (!/^get.+TextureInfo$/.test(name)) continue;
        const getter = (extension as unknown as Record<string, unknown>)[name];
        if (typeof getter !== 'function') continue;
        let value: unknown;
        try {
          value = getter.call(extension);
        } catch {
          continue;
        }
        if (value && typeof value === 'object' && 'getWrapS' in value && 'getWrapT' in value) {
          infos.push(value as { getWrapS(): number; getWrapT(): number; getTexCoord?(): number });
        }
      }
    }
  }
  return infos;
}

function triangleWorldArea(positions: ArrayLike<number>, ia: number, ib: number, ic: number, elements: ArrayLike<number>): number {
  const ax = Number(positions[ia]);
  const ay = Number(positions[ia + 1]);
  const az = Number(positions[ia + 2]);
  const bx = Number(positions[ib]);
  const by = Number(positions[ib + 1]);
  const bz = Number(positions[ib + 2]);
  const cx = Number(positions[ic]);
  const cy = Number(positions[ic + 1]);
  const cz = Number(positions[ic + 2]);
  if (!Number.isFinite(ax) || !Number.isFinite(ay) || !Number.isFinite(az)
    || !Number.isFinite(bx) || !Number.isFinite(by) || !Number.isFinite(bz)
    || !Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(cz)) return 0;
  const wax = elements[0]! * ax + elements[4]! * ay + elements[8]! * az + elements[12]!;
  const way = elements[1]! * ax + elements[5]! * ay + elements[9]! * az + elements[13]!;
  const waz = elements[2]! * ax + elements[6]! * ay + elements[10]! * az + elements[14]!;
  const wbx = elements[0]! * bx + elements[4]! * by + elements[8]! * bz + elements[12]!;
  const wby = elements[1]! * bx + elements[5]! * by + elements[9]! * bz + elements[13]!;
  const wbz = elements[2]! * bx + elements[6]! * by + elements[10]! * bz + elements[14]!;
  const wcx = elements[0]! * cx + elements[4]! * cy + elements[8]! * cz + elements[12]!;
  const wcy = elements[1]! * cx + elements[5]! * cy + elements[9]! * cz + elements[13]!;
  const wcz = elements[2]! * cx + elements[6]! * cy + elements[10]! * cz + elements[14]!;
  const abx = wbx - wax;
  const aby = wby - way;
  const abz = wbz - waz;
  const acx = wcx - wax;
  const acy = wcy - way;
  const acz = wcz - waz;
  const crossX = aby * acz - abz * acy;
  const crossY = abz * acx - abx * acz;
  const crossZ = abx * acy - aby * acx;
  return Math.hypot(crossX, crossY, crossZ) * 0.5;
}

function checkMaterialAndGeometryHealth(document: Document, findings: Finding[], reportMaterialRules: boolean, reportDegenerate: boolean): void {
  const missingUv = new Map<string, Set<string>>();
  const uvOutOfRange = new Map<string, Set<string>>();
  const alphaBlend = new Map<string, Set<string>>();
  const doubleSided = new Map<string, { area: number; materials: Set<string> }>();
  const degenerateByNode = new Map<string, number>();
  const cache = new WeakMap<Primitive, PrimitiveHealth>();
  let doubleSidedArea = 0;
  const add = (map: Map<string, Set<string>>, node: string, material: string): void => {
    const set = map.get(node) ?? new Set<string>();
    set.add(material);
    map.set(node, set);
  };
  const health = (primitive: Primitive): PrimitiveHealth => {
    let entry = cache.get(primitive);
    if (!entry) {
      entry = {
        triangles: countTriangles(primitive),
        positionsLoaded: false,
        positions: null,
        indices: primitive.getIndices()?.getArray() ?? undefined,
      };
      cache.set(primitive, entry);
    }
    return entry;
  };
  for (const node of activeSceneNodes(document)) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const nodeName = node.getName() || '(unnamed mesh node)';
    const instances = instanceCount(node);
    for (const primitive of mesh.listPrimitives()) {
      const material = primitive.getMaterial();
      const materialName = material?.getName() || '(default material)';
      const primitiveHealth = health(primitive);
      const triangles = primitiveHealth.triangles;

      if (material) {
        const textured = [material.getBaseColorTexture(), material.getMetallicRoughnessTexture(), material.getNormalTexture(),
          material.getOcclusionTexture(), material.getEmissiveTexture(), ...materialExtensionTextures(material)].some(Boolean);
        if (primitiveHealth.missingUv === undefined) {
          if (!textured) {
            primitiveHealth.missingUv = false;
            primitiveHealth.uvOutside = false;
          } else {
            const textureInfos = materialTextureInfos(material);
            const uvSets = new Set<string>();
            for (const info of textureInfos) {
              const set = typeof info.getTexCoord === 'function' ? Math.max(0, Number(info.getTexCoord()) || 0) : 0;
              uvSets.add(`TEXCOORD_${set}`);
            }
            if (uvSets.size === 0) uvSets.add('TEXCOORD_0');
            let missing = false;
            let outside = false;
            for (const semantic of uvSets) {
              const uv = primitive.getAttribute(semantic);
              if (!uv) {
                missing = true;
                continue;
              }
              const infosForSet = textureInfos.filter((info) => {
                const set = typeof info.getTexCoord === 'function' ? Math.max(0, Number(info.getTexCoord()) || 0) : 0;
                return `TEXCOORD_${set}` === semantic;
              });
              // Tiled floors, walls and roofs legitimately leave [0,1] when the
              // sampler is REPEAT. Only CLAMP_TO_EDGE is a contract trap; a huge
              // |u| or |v| value is treated as an exporter anomaly regardless.
              const clampS = infosForSet.some((info) => info.getWrapS() === 33071);
              const clampT = infosForSet.some((info) => info.getWrapT() === 33071);
              const values = decodedAccessorArray(uv);
              if (!values) continue;
              const elementSize = Math.max(2, uv.getElementSize());
              for (let index = 0; index + 1 < values.length; index += elementSize) {
                const u = Number(values[index]);
                const v = Number(values[index + 1]);
                if (!Number.isFinite(u) || !Number.isFinite(v)
                  || (clampS && (u < -UV_CLAMP_TOLERANCE || u > 1 + UV_CLAMP_TOLERANCE))
                  || (clampT && (v < -UV_CLAMP_TOLERANCE || v > 1 + UV_CLAMP_TOLERANCE))
                  || Math.abs(u) > UV_ANOMALY_LIMIT || Math.abs(v) > UV_ANOMALY_LIMIT) {
                  outside = true;
                  break;
                }
              }
              if (outside) break;
            }
            primitiveHealth.missingUv = missing;
            primitiveHealth.uvOutside = outside;
          }
        }
        if (primitiveHealth.missingUv) add(missingUv, nodeName, materialName);
        if (primitiveHealth.uvOutside) add(uvOutOfRange, nodeName, materialName);
        if (reportMaterialRules && material.getAlphaMode() === 'BLEND' && triangles * instances >= 500) {
          add(alphaBlend, nodeName, materialName);
        }
      }

      const doubleSidedMaterial = reportMaterialRules && material?.getDoubleSided() === true;
      if (reportDegenerate && triangles > 0 && primitiveHealth.degenerate === undefined) {
        if (!primitiveHealth.positionsLoaded) {
          primitiveHealth.positions = decodedAccessorArray(primitive.getAttribute('POSITION'));
          primitiveHealth.positionsLoaded = true;
        }
        primitiveHealth.degenerate = 0;
        if (primitiveHealth.positions) {
          const scanLimit = Math.min(triangles, 1_000_000);
          for (let triangle = 0; triangle < scanLimit; triangle += 1) {
            const local = primitiveTriangleIndices(primitive, triangle, primitiveHealth.indices);
            if (!local) continue;
            const ia = local[0] * 3;
            const ib = local[1] * 3;
            const ic = local[2] * 3;
            const ax = Number(primitiveHealth.positions[ia]);
            const ay = Number(primitiveHealth.positions[ia + 1]);
            const az = Number(primitiveHealth.positions[ia + 2]);
            const bx = Number(primitiveHealth.positions[ib]);
            const by = Number(primitiveHealth.positions[ib + 1]);
            const bz = Number(primitiveHealth.positions[ib + 2]);
            const cx = Number(primitiveHealth.positions[ic]);
            const cy = Number(primitiveHealth.positions[ic + 1]);
            const cz = Number(primitiveHealth.positions[ic + 2]);
            const abx = bx - ax;
            const aby = by - ay;
            const abz = bz - az;
            const acx = cx - ax;
            const acy = cy - ay;
            const acz = cz - az;
            const crossX = aby * acz - abz * acy;
            const crossY = abz * acx - abx * acz;
            const crossZ = abx * acy - aby * acx;
            const finite = Number.isFinite(ax) && Number.isFinite(ay) && Number.isFinite(az)
              && Number.isFinite(bx) && Number.isFinite(by) && Number.isFinite(bz)
              && Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(cz);
            if (!finite || crossX * crossX + crossY * crossY + crossZ * crossZ <= 1e-24) primitiveHealth.degenerate += 1;
          }
        }
      }
      if (reportDegenerate && primitiveHealth.degenerate) {
        degenerateByNode.set(nodeName, (degenerateByNode.get(nodeName) ?? 0) + primitiveHealth.degenerate * instances);
      }

      if (!doubleSidedMaterial || triangles <= 0) continue;
      if (!primitiveHealth.positionsLoaded) {
        primitiveHealth.positions = decodedAccessorArray(primitive.getAttribute('POSITION'));
        primitiveHealth.positionsLoaded = true;
      }
      if (!primitiveHealth.positions) continue;
      let nodeArea = 0;
      const scanLimit = Math.min(triangles, 1_000_000);
      for (const instanceMatrix of worldInstanceMatrices(node)) {
        const elements = instanceMatrix.elements;
        for (let triangle = 0; triangle < scanLimit; triangle += 1) {
          const local = primitiveTriangleIndices(primitive, triangle, primitiveHealth.indices);
          if (!local) continue;
          nodeArea += triangleWorldArea(primitiveHealth.positions, local[0] * 3, local[1] * 3, local[2] * 3, elements);
        }
      }
      if (nodeArea > 0) {
        doubleSidedArea += nodeArea;
        const entry = doubleSided.get(nodeName) ?? { area: 0, materials: new Set<string>() };
        entry.area += nodeArea;
        entry.materials.add(materialName);
        doubleSided.set(nodeName, entry);
      }
    }
  }

  if (reportDegenerate && degenerateByNode.size > 0) {
    const total = [...degenerateByNode.values()].reduce((sum, value) => sum + value, 0);
    findings.push(makeFinding(
      'L2_DEGENERATE_TRIANGLES', 'L2', 'WARN', total, 0,
      `Found ${total} zero-area or non-finite triangle(s) across ${degenerateByNode.size} mesh node(s).`,
      'Remove degenerate faces and duplicate vertices before export; they waste triangles and can break normals/tangents.',
      { nodeNames: [...degenerateByNode.keys()].slice(0, 10) },
    ));
  }

  if (!reportMaterialRules) return;
  const push = (map: Map<string, Set<string>>, ruleId: string, severity: Finding['severity'], message: string, hint: string): void => {
    if (map.size === 0) return;
    const nodes = [...map.keys()].slice(0, 10);
    const materials = [...new Set([...map.values()].flatMap((set) => [...set]))].slice(0, 10);
    findings.push(makeFinding(ruleId, 'L1', severity, map.size, 'material/UV contract', message, hint, {
      nodeNames: nodes,
      materialNames: materials,
    }));
  };
  push(missingUv, 'L1_MISSING_UV', 'ERROR',
    'A textured material is used on a primitive without TEXCOORD_0. The texture cannot be sampled correctly.',
    'Add a UV map in Blender or remove the texture from the material.');
  push(uvOutOfRange, 'L1_UV_OUT_OF_RANGE', 'WARN',
    'UV coordinates leave [0,1] on a CLAMP_TO_EDGE texture, or contain an exporter anomaly (|u| or |v| > 100).',
    'Set wrapS/wrapT to REPEAT for tiling materials, keep UVs inside [0,1] for CLAMP_TO_EDGE textures, and repair corrupted UV exports.');
  push(alphaBlend, 'L1_ALPHA_BLEND_MATERIAL', 'WARN',
    'Large primitives use ALPHA_MODE_BLEND, which can break depth sorting and mobile compatibility.',
    'Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.');
  if (doubleSided.size > 0 && doubleSidedArea > DOUBLE_SIDED_AREA_M2) {
    const ordered = [...doubleSided.entries()].sort((a, b) => b[1].area - a[1].area);
    findings.push(makeFinding(
      'L1_DOUBLE_SIDED_HEAVY', 'L1', 'WARN', roundEvidence(doubleSidedArea), DOUBLE_SIDED_AREA_M2,
      `Double-sided surfaces total ${roundEvidence(doubleSidedArea)} m² of world-space area; doubled fragment work can hide inverted normals.`,
      'Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.',
      {
        nodeNames: ordered.map(([nodeName]) => nodeName).slice(0, 10),
        materialNames: [...new Set(ordered.flatMap(([, entry]) => [...entry.materials]))].slice(0, 10),
      },
    ));
  }
}

function checkOrphans(document: Document, findings: Finding[]): void {
  const root = document.getRoot();
  const activeMeshes = new Set(activeSceneNodes(document).map((node) => node.getMesh()).filter((mesh): mesh is NonNullable<typeof mesh> => Boolean(mesh)));
  const unusedMeshes = root.listMeshes().filter((mesh) => !activeMeshes.has(mesh));
  // Only materials and textures reachable from the active scene are "used".
  // A material on an orphaned mesh is itself prunable, and its textures are
  // reported as orphan textures rather than silently counted as used.
  const usedMaterials = new Set<Material>();
  const usedAccessors = new Set<Accessor>();
  const collectAccessor = (accessor: Accessor | null): void => {
    if (accessor) usedAccessors.add(accessor);
  };
  const collectPrimitive = (primitive: Primitive): void => {
    for (const accessor of primitive.listAttributes()) collectAccessor(accessor);
    collectAccessor(primitive.getIndices());
    for (const target of primitive.listTargets()) {
      for (const semantic of ['POSITION', 'NORMAL', 'TANGENT']) collectAccessor(target.getAttribute(semantic));
    }
  };
  for (const node of activeSceneNodes(document)) {
    const mesh = node.getMesh();
    if (mesh) {
      for (const primitive of mesh.listPrimitives()) {
        collectPrimitive(primitive);
        const material = primitive.getMaterial();
        if (material) usedMaterials.add(material);
        const variants = primitive.getExtension<MappingList>('KHR_materials_variants');
        if (variants && 'listMappings' in variants) {
          for (const mapping of variants.listMappings()) {
            const variantMaterial = mapping.getMaterial();
            if (variantMaterial) usedMaterials.add(variantMaterial);
          }
        }
      }
    }
    const skin = node.getSkin();
    if (skin) {
      collectAccessor(skin.getInverseBindMatrices());
      for (const joint of skin.listJoints()) {
        const jointSkin = joint.getSkin();
        if (jointSkin && jointSkin !== skin) collectAccessor(jointSkin.getInverseBindMatrices());
      }
    }
    const instancing = node.getExtension('EXT_mesh_gpu_instancing');
    if (instancing && 'listAttributes' in instancing && typeof instancing.listAttributes === 'function') {
      for (const accessor of instancing.listAttributes()) collectAccessor(accessor);
    }
  }
  for (const animation of root.listAnimations()) {
    for (const sampler of animation.listSamplers()) {
      collectAccessor(sampler.getInput());
      collectAccessor(sampler.getOutput());
    }
  }
  const unusedMaterials = root.listMaterials().filter((material) => !usedMaterials.has(material));
  const usedTextures = new Set<Texture>();
  for (const material of usedMaterials) {
    for (const texture of [material.getBaseColorTexture(), material.getMetallicRoughnessTexture(), material.getNormalTexture(), material.getOcclusionTexture(), material.getEmissiveTexture(), ...materialExtensionTextures(material)]) {
      if (texture) usedTextures.add(texture);
    }
  }
  const unusedTextures = root.listTextures().filter((texture) => !usedTextures.has(texture));
  const unusedAccessors = root.listAccessors().filter((accessor) => !usedAccessors.has(accessor));
  const total = unusedMeshes.length + unusedMaterials.length + unusedTextures.length + unusedAccessors.length;
  if (total > 0) {
    const meshNames = root.listMeshes();
    const materialNames = root.listMaterials();
    const textureNames = root.listTextures();
    const accessorNames = root.listAccessors();
    const meshTargets = unusedMeshes.map((mesh) => `mesh[${meshNames.indexOf(mesh)}] ${mesh.getName() || '(unnamed mesh)'}`).slice(0, 10);
    const materialTargets = unusedMaterials.map((material) => `material[${materialNames.indexOf(material)}] ${material.getName() || '(unnamed material)'}`).slice(0, 10);
    const textureTargets = unusedTextures.map((texture) => {
      const index = textureNames.indexOf(texture);
      const imageSuffix = texture.getImage() ? ` (image[${index}])` : '';
      return `texture[${index}] ${texture.getName() || texture.getURI() || '(unnamed texture)'}${imageSuffix}`;
    }).slice(0, 10);
    const accessorTargets = unusedAccessors.map((accessor) => `accessor[${accessorNames.indexOf(accessor)}] ${accessor.getName() || '(unnamed accessor)'}`).slice(0, 10);
    const imageTargets = unusedTextures
      .filter((texture) => Boolean(texture.getImage()))
      .map((texture) => `image[${textureNames.indexOf(texture)}] ${texture.getName() || texture.getURI() || '(unnamed image)'}`)
      .slice(0, 10);
    findings.push(makeFinding(
      'L1_ORPHAN_RESOURCE', 'L1', 'WARN', total, 0,
      `Found ${unusedMeshes.length} unused mesh(es), ${unusedMaterials.length} unused material(s), ${unusedTextures.length} unused texture(s) and ${unusedAccessors.length} unused accessor(s) outside the active scene graph.`,
      'Run a prune pass before shipping; orphan resources inflate download size and GPU upload.',
      {
        nodeNames: meshTargets,
        materialNames: materialTargets,
        textureNames: textureTargets,
        resourceNames: [...meshTargets, ...materialTargets, ...textureTargets, ...accessorTargets, ...imageTargets],
        ...(imageTargets.length > 0 ? { imageNames: imageTargets } : {}),
      },
    ));
  }
}

function checkGodotSuffixes(document: Document, findings: Finding[]): void {
  const suffixes = ['-colonly', '-convcol', '-col', '-navmesh'];
  for (const node of activeSceneNodes(document)) {
    const name = node.getName();
    if (!suffixes.some((suffix) => name.endsWith(suffix))) continue;
    const mesh = node.getMesh();
    if (!mesh) continue;
    const triangles = mesh.listPrimitives().reduce((sum, primitive) => sum + countTriangles(primitive), 0) * instanceCount(node);
    if (triangles > 2000) {
      findings.push(makeFinding(
        'L2_GODOT_COLLISION_BUDGET', 'L2', 'WARN', triangles, 2000,
        `Godot collision suffix ${name} carries ${triangles} triangles. A collision proxy should stay under 2000 triangles.`,
        'Simplify the collision mesh or use a box/capsule proxy; keep the suffix on the node name, not only the mesh name.',
        { nodeNames: [name] },
      ));
    }
  }
}

function checkDeformedGeometry(document: Document, findings: Finding[]): void {
  let skinnedNodes = 0;
  let morphedNodes = 0;
  for (const node of activeSceneNodes(document)) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    if (node.getSkin()) skinnedNodes += 1;
    if (mesh.listPrimitives().some((primitive) => primitive.listTargets().length > 0)) morphedNodes += 1;
  }
  if (skinnedNodes > 0) {
    findings.push(makeFinding(
      'L2_SKINNED_MESH_UNVERIFIED', 'L2', 'WARN', skinnedNodes, 'static bind-pose geometry',
      'The scene contains skinned mesh nodes; bounds and walkability are measured in bind pose.',
      'Validate the maximum deformation and the actual collision mesh in the game engine before shipping.',
    ));
  }
  if (morphedNodes > 0) {
    findings.push(makeFinding(
      'L2_MORPH_TARGETS_UNVERIFIED', 'L2', 'WARN', morphedNodes, 'base mesh without morph displacement',
      'The scene contains morph targets; bounds are measured without morph-target displacement.',
      'Check extreme morph states and collision bounds in the engine, or remove unused morph targets.',
    ));
  }
}

function enrichFindingTargets(document: Document, findings: Finding[]): void {
  const nodes = activeSceneNodes(document)
    .filter((node) => node.getName())
    .map((node) => ({ name: node.getName(), position: node.getWorldTranslation() }));
  for (const finding of findings) {
    if (!finding.position || finding.targets?.nodeNames?.length) continue;
    // These rules need a new marker or a level/scale decision, not a random
    // nearest mesh. Pointing at Cube_75 for a missing SPAWN_ is actively wrong.
    if (finding.ruleId === 'L4_REQUIRED_NODES_MISSING'
      || finding.ruleId === 'L4_WALKABLE_AREA_LOW'
      || finding.ruleId.startsWith('L2_BOUNDS_')) continue;
    const nearest = nodes
      .map((node) => ({
        name: node.name,
        distance: Math.hypot(
          node.position[0] - finding.position![0],
          node.position[1] - finding.position![1],
          node.position[2] - finding.position![2],
        ),
      }))
      .filter((node) => node.distance <= 25)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3)
      .map((node) => node.name);
    if (nearest.length > 0) finding.targets = { ...finding.targets, nodeNames: nearest };
  }
}

function attachRemediations(findings: Finding[], metrics: SceneMetrics, profile: PolicyProfile): void {
  const numeric = (value: number | string): number | null => {
    const parsed = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '').match(/-?\d+(\.\d+)?/)?.[0]);
    return Number.isFinite(parsed) ? parsed : null;
  };
  for (const finding of findings) {
    const nodeNames = finding.targets?.nodeNames;
    const materialNames = finding.targets?.materialNames;
    const textureNames = finding.targets?.textureNames;
    let remediation: FindingRemediation | undefined;
    switch (finding.ruleId) {
      case 'L1_TRIANGLE_BUDGET': {
        const current = numeric(finding.measured);
        const limit = numeric(finding.limit);
        if (current && limit && current > limit) {
          const excess = current - limit;
          const selected: string[] = [];
          let removed = 0;
          for (const entry of metrics.triangleBreakdown ?? []) {
            if (removed >= excess) break;
            selected.push(entry.nodeName);
            removed += entry.triangles;
          }
          remediation = {
            action: 'decimate',
            targetNodes: selected.length > 0 ? selected : (nodeNames ?? []),
            current,
            limit,
            targetRatio: Math.round(limit / current * 100) / 100,
          };
        }
        break;
      }
      case 'L1_DRAW_CALL_BUDGET': {
        const current = numeric(finding.measured);
        const limit = numeric(finding.limit);
        if (current && limit) remediation = { action: 'merge_primitives', targetNodes: nodeNames ?? [], targetMaterials: materialNames ?? [], current, limit, mergeAtLeast: Math.ceil(current - limit) };
        break;
      }
      case 'L1_VRAM_BUDGET': {
        const current = numeric(finding.measured);
        const limit = numeric(finding.limit);
        if (current && limit) remediation = { action: 'reduce_vram', targetTextures: textureNames ?? [], targetNodes: nodeNames ?? [], current, limit, mode: profile.budgets.vramMode ?? 'raw-rgba8' };
        break;
      }
      case 'L1_TEXTURE_SIZE':
        if (textureNames?.length) remediation = { action: 'resize_texture', targets: textureNames, maxDim: numeric(finding.limit) };
        break;
      case 'L1_TEXTURE_NPOT':
        if (textureNames?.length) remediation = { action: 'resize_texture', targets: textureNames, maxDim: 2048, note: 'power-of-two dimensions' };
        break;
      case 'L1_TEXEL_DENSITY':
        if (textureNames?.length) remediation = { action: 'resize_texture', targets: textureNames, maxDim: 1024, note: 'reduce texel density for small object' };
        break;
      case 'L1_MISSING_UV':
        if (nodeNames?.length) remediation = { action: 'add_uv', targetNodes: nodeNames };
        break;
      case 'L1_ALPHA_BLEND_MATERIAL':
        if (materialNames?.length) remediation = { action: 'set_material_opaque', targetMaterials: materialNames };
        break;
      case 'L1_DOUBLE_SIDED_LARGE':
      case 'L1_DOUBLE_SIDED_HEAVY':
        if (materialNames?.length) remediation = { action: 'disable_double_sided', targetMaterials: materialNames };
        break;
      case 'L2_GROUND_ALIGNMENT': {
        const delta = numeric(finding.measured);
        if (delta !== null) remediation = { action: 'translate_root', axis: 'y', deltaMeters: -delta };
        break;
      }
      case 'L2_BOUNDS_X':
      case 'L2_BOUNDS_Y':
      case 'L2_BOUNDS_Z':
        remediation = { action: 'fix_bounds', axis: finding.ruleId.slice(-1).toLowerCase(), current: numeric(finding.measured), limit: numeric(finding.limit) };
        break;
      case 'L2_NEGATIVE_SCALE':
        if (nodeNames?.length) remediation = { action: 'apply_scale', targetNodes: nodeNames };
        break;
      case 'L2_NORMALIZED_AI_SCALE':
        remediation = {
          action: 'rescale_to_meters',
          current: numeric(finding.measured),
          expected: '0.5-2.0 m envelope is suspicious for an intended real-world prop',
          targetNodes: nodeNames ?? [],
        };
        break;
      case 'L2_DEGENERATE_TRIANGLES':
        if (nodeNames?.length) remediation = { action: 'remove_degenerate_triangles', targetNodes: nodeNames };
        break;
      case 'L0_INVALID_GEOMETRY':
        if (nodeNames?.length) remediation = { action: 'repair_geometry', targetNodes: nodeNames };
        break;
      case 'L1_ORPHAN_RESOURCE':
        remediation = {
          action: 'prune_resources',
          targetTextures: textureNames ?? [],
          targetNodes: nodeNames ?? [],
          targetMaterials: materialNames ?? [],
          ...(finding.targets?.resourceNames?.length ? { targetResources: finding.targets.resourceNames } : {}),
          ...(finding.targets?.imageNames?.length ? { targetImages: finding.targets.imageNames } : {}),
        };
        break;
      case 'L3_FLOOR_HOLE':
        remediation = { action: 'close_opening', position: finding.position ?? null, areaM2: numeric(finding.measured) };
        break;
      case 'L3_FLOOR_EDGE':
        remediation = { action: 'add_guardrail', position: finding.position ?? null, targetNodes: nodeNames ?? [] };
        break;
      case 'L3_SINGLE_SIDED_WALLS':
        remediation = { action: 'add_thickness_or_backfaces', targetNodes: nodeNames ?? [], targetMaterials: materialNames ?? [] };
        break;
      case 'L4_REQUIRED_NODES_MISSING': {
        const prefix = String(finding.message).match(/prefix\s+(\S+?);/i)?.[1] ?? String(finding.message).match(/(SPAWN_|ZONE_|CONNECTOR_)/)?.[1];
        if (prefix) {
          const suggestedPosition = (finding.remediation as { suggestedPosition?: unknown } | undefined)?.suggestedPosition
            ?? finding.position
            ?? null;
          remediation = { action: 'add_required_node', prefix, min: numeric(finding.limit), suggestedPosition };
        }
        break;
      }
      case 'L4_WALKABLE_AREA_LOW':
        remediation = { action: 'increase_walkable_area', current: numeric(finding.measured), limit: numeric(finding.limit), position: finding.position ?? null };
        break;
      case 'L4_BOTTLENECK':
        remediation = { action: 'widen_passage', position: finding.position ?? null, requiredWidth: numeric(finding.limit) };
        break;
      default:
        break;
    }
    if (remediation) finding.remediation = remediation;
  }
}

function checkBudgets(metrics: SceneMetrics, profile: PolicyProfile, findings: Finding[]): void {
  const vramMode = profile.budgets.vramMode ?? 'raw-rgba8';
  const compressionRatio = profile.budgets.textureCompressionRatio ?? (vramMode === 'compressed-engine' ? 4 : 1);
  const textureDetails = metrics.textureBreakdown?.length
    ? `\n\nTexture breakdown (RGBA8 plus mip levels; effective VRAM mode: ${vramMode}${vramMode === 'compressed-engine' ? `, ${compressionRatio}:1 approximation` : ''}):\n${metrics.textureBreakdown.map((texture) =>
      `- ${texture.name} [texture ${texture.index}], ${texture.width}×${texture.height}: ${texture.rgba8MB} MiB raw RGBA8; about ${texture.compressedApproxMB} MiB effective`,
    ).join('\n')}`
    : '';
  const rules: Array<{ id: string; measured: number; limit: number; label: string; hint: string }> = [
    { id: 'L1_TRIANGLE_BUDGET', measured: metrics.triangles, limit: profile.budgets.maxTriangles, label: 'Triangle count exceeds the profile budget.', hint: 'Decimate the heaviest mesh nodes listed in targets.' },
    { id: 'L1_DRAW_CALL_BUDGET', measured: metrics.drawCalls, limit: profile.budgets.maxDrawCalls, label: 'Draw calls exceed the profile budget.', hint: 'Merge primitives on the listed nodes and materials.' },
    { id: 'L1_VRAM_BUDGET', measured: metrics.estimatedVramMB, limit: profile.budgets.maxVramMB, label: 'Estimated runtime VRAM exceeds the profile budget.', hint: `Reduce texture sizes/count or geometry memory.${textureDetails}` },
    { id: 'L1_TEXTURE_SIZE', measured: metrics.maxTextureSize, limit: profile.budgets.maxTextureSize, label: 'Maximum texture size exceeds the profile limit.', hint: `Resize textures to the profile limit.${textureDetails}` },
  ];
  const textureTargets = metrics.textureBreakdown?.map((texture) =>
    `${texture.name} [texture ${texture.index}] ${texture.width}x${texture.height} ${texture.rgba8MB} MiB`,
  ).slice(0, 5);
  const triangleNodes = metrics.triangleBreakdown ?? [];
  const heavyNodeTargets = triangleNodes.map((entry) => entry.nodeName).slice(0, 5);
  const drawCallNodes = metrics.drawCallBreakdown ?? [];
  const drawCallMaterialCounts = metrics.drawCallMaterialBreakdown ?? [];
  const drawCallNodeTargets = drawCallNodes.map((entry) => entry.nodeName).slice(0, 5);
  const drawCallMaterialTargets = drawCallMaterialCounts.map((entry) => entry.materialName).slice(0, 10);
  const drawCallTargets = drawCallNodeTargets.length > 0 || drawCallMaterialTargets.length > 0
    ? { nodeNames: drawCallNodeTargets, materialNames: drawCallMaterialTargets }
    : undefined;
  const vramTargets: FindingTargets = {
    ...(textureTargets && textureTargets.length > 0 ? { textureNames: textureTargets } : {}),
    ...(heavyNodeTargets.length > 0 ? { nodeNames: heavyNodeTargets } : {}),
  };
  for (const rule of rules) {
    if (rule.measured <= rule.limit) continue;
    let targets: FindingTargets | undefined;
    if (rule.id === 'L1_DRAW_CALL_BUDGET') targets = drawCallTargets;
    else if (rule.id === 'L1_TRIANGLE_BUDGET') targets = heavyNodeTargets.length > 0 ? { nodeNames: heavyNodeTargets } : undefined;
    else if (rule.id === 'L1_VRAM_BUDGET') targets = vramTargets.nodeNames?.length || vramTargets.textureNames?.length ? vramTargets : undefined;
    else targets = textureTargets && textureTargets.length > 0 ? { textureNames: textureTargets } : undefined;
    const hint = rule.id === 'L1_DRAW_CALL_BUDGET' && drawCallMaterialCounts.length > 0
      ? `${rule.hint} Top nodes: ${drawCallNodes.slice(0, 5).map((entry) => `${entry.nodeName} (${entry.primitives} primitives)`).join(', ')}. Top materials by primitive count: ${drawCallMaterialCounts.slice(0, 5).map((entry) => `${entry.materialName} (${entry.primitives})`).join(', ')}. Merge enough groups to save at least ${Math.ceil(rule.measured - rule.limit)} draw calls.`
      : rule.id === 'L1_TRIANGLE_BUDGET' && triangleNodes.length > 0
        ? `${rule.hint} Top nodes: ${triangleNodes.slice(0, 5).map((entry) => `${entry.nodeName} (${entry.triangles.toLocaleString('en-US')} tris)`).join(', ')}.`
        : rule.hint;
    findings.push(makeFinding(rule.id, 'L1', 'ERROR', roundEvidence(rule.measured), rule.limit, rule.label, hint, targets));
  }
  const warnAt = profile.budgets.maxTrianglesWarn;
  if (warnAt !== undefined && metrics.triangles > warnAt && metrics.triangles <= profile.budgets.maxTriangles) {
    findings.push(makeFinding(
      'L1_TRIANGLE_BUDGET', 'L1', 'WARN', roundEvidence(metrics.triangles), warnAt,
      'Triangle count is above the profile warning threshold but still inside the hard budget.',
      `Plan a decimation pass before the asset grows past ${profile.budgets.maxTriangles.toLocaleString('en-US')} triangles.${triangleNodes.length > 0 ? ` Top nodes: ${triangleNodes.slice(0, 5).map((entry) => `${entry.nodeName} (${entry.triangles.toLocaleString('en-US')} tris)`).join(', ')}.` : ''}`,
      heavyNodeTargets.length > 0 ? { nodeNames: heavyNodeTargets } : undefined,
    ));
  }
}

function checkConnectorPositions(document: Document, profile: PolicyProfile, findings: Finding[]): void {
  if (!profile.checks.connectors || !profile.connectors) return;
  const nodes = activeSceneNodes(document);
  for (const point of profile.connectors.points) {
    const matches = nodes.filter((node) => node.getName() === point.nodeName);
    if (matches.length !== 1) {
      findings.push(makeFinding(
        matches.length === 0 ? 'L2_CONNECTOR_NODE_MISSING' : 'L2_CONNECTOR_NODE_DUPLICATE',
        'L2', 'ERROR', matches.length, 1,
        `Connector ${point.id} requires exactly one active node named ${point.nodeName}.`,
        'Add one glTF node with the exact name or remove duplicates.',
      ));
      continue;
    }
    const actual = matches[0].getWorldTranslation();
    const distance = Math.hypot(
      actual[0] - point.position[0],
      actual[1] - point.position[1],
      actual[2] - point.position[2],
    );
    if (distance > profile.connectors.toleranceMeters) {
      findings.push(makeFinding(
        'L2_CONNECTOR_POSITION', 'L2', 'ERROR', roundEvidence(distance), profile.connectors.toleranceMeters,
        `Connector ${point.id} is not at the expected world coordinate in meters.`,
        `Move ${point.nodeName} to [${point.position.join(', ')}] or update the profile coordinate and tolerance.`,
      ));
    }
    if (point.forward) {
      const matrix = new Matrix4().fromArray(matches[0].getWorldMatrix());
      const actualForward = new Vector3(0, 0, 1).transformDirection(matrix);
      const expectedForward = new Vector3(...point.forward).normalize();
      const angleErrorDeg = Math.acos(Math.max(-1, Math.min(1, actualForward.dot(expectedForward)))) * 180 / Math.PI;
      const allowedErrorDeg = profile.connectors.directionToleranceDeg ?? 5;
      if (angleErrorDeg > allowedErrorDeg) {
        findings.push(makeFinding(
          'L2_CONNECTOR_DIRECTION', 'L2', 'ERROR', roundEvidence(angleErrorDeg), allowedErrorDeg,
          `Connector ${point.id} points outside the expected direction.`,
          `Rotate ${point.nodeName}: its local +Z axis must match forward [${point.forward.join(', ')}].`,
        ));
      }
    }
  }
}

interface WorldBounds {
  min: [number, number, number];
  max: [number, number, number];
}

interface MeshInstanceBounds extends WorldBounds {
  name: string;
  triangles: number;
}

interface GeometryCluster extends WorldBounds {
  items: MeshInstanceBounds[];
  triangles: number;
}

function emptyWorldBounds(): WorldBounds {
  return { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
}

function includeWorldBounds(target: WorldBounds, source: WorldBounds): void {
  for (let axis = 0; axis < 3; axis += 1) {
    target.min[axis] = Math.min(target.min[axis], source.min[axis]);
    target.max[axis] = Math.max(target.max[axis], source.max[axis]);
  }
}

function accessorBounds(accessor: Accessor): WorldBounds | null {
  let min = accessor.getMinNormalized([]);
  let max = accessor.getMaxNormalized([]);
  if (min.length >= 3 && max.length >= 3 && [...min.slice(0, 3), ...max.slice(0, 3)].every(Number.isFinite)) {
    return { min: min.slice(0, 3) as [number, number, number], max: max.slice(0, 3) as [number, number, number] };
  }
  const values = decodedAccessorArray(accessor);
  if (!values) return null;
  const elementSize = Math.max(3, accessor.getElementSize());
  min = [Infinity, Infinity, Infinity];
  max = [-Infinity, -Infinity, -Infinity];
  for (let index = 0; index + 2 < values.length; index += elementSize) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = Number(values[index + axis]);
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }
  return min.every(Number.isFinite) && max.every(Number.isFinite)
    ? { min: min as [number, number, number], max: max as [number, number, number] }
    : null;
}

function transformBounds(bounds: WorldBounds, matrix: Matrix4): WorldBounds {
  const transformed = emptyWorldBounds();
  for (let x = 0; x < 2; x += 1) {
    for (let y = 0; y < 2; y += 1) {
      for (let z = 0; z < 2; z += 1) {
        const point = new Vector3(
          bounds[x ? 'max' : 'min'][0],
          bounds[y ? 'max' : 'min'][1],
          bounds[z ? 'max' : 'min'][2],
        ).applyMatrix4(matrix);
        for (let axis = 0; axis < 3; axis += 1) {
          transformed.min[axis] = Math.min(transformed.min[axis], point.getComponent(axis));
          transformed.max[axis] = Math.max(transformed.max[axis], point.getComponent(axis));
        }
      }
    }
  }
  return transformed;
}

function horizontalBoundsGap(a: WorldBounds, b: WorldBounds): number {
  const gapX = Math.max(a.min[0] - b.max[0], b.min[0] - a.max[0], 0);
  const gapZ = Math.max(a.min[2] - b.max[2], b.min[2] - a.max[2], 0);
  return Math.hypot(gapX, gapZ);
}

function checkDetachedClusters(document: Document, metrics: SceneMetrics, findings: Finding[]): void {
  if (metrics.triangles <= 0) return;
  const items: MeshInstanceBounds[] = [];
  for (const node of activeSceneNodes(document)) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const matrices = [...worldInstanceMatrices(node)];
    if (matrices.length === 0) continue;
    const localPrimitives = mesh.listPrimitives().flatMap((primitive) => {
      const accessor = primitive.getAttribute('POSITION');
      const bounds = accessor ? accessorBounds(accessor) : null;
      const triangles = countTriangles(primitive);
      return bounds && triangles > 0 ? [{ bounds, triangles }] : [];
    });
    if (localPrimitives.length === 0) continue;
    const trianglesPerInstance = localPrimitives.reduce((sum, primitive) => sum + primitive.triangles, 0);
    for (const [instanceIndex, matrix] of matrices.entries()) {
      const bounds = emptyWorldBounds();
      for (const primitive of localPrimitives) includeWorldBounds(bounds, transformBounds(primitive.bounds, matrix));
      items.push({
        ...bounds,
        name: `${node.getName() || '(unnamed mesh node)'}${matrices.length > 1 ? ` [instance ${instanceIndex + 1}]` : ''}`,
        triangles: trianglesPerInstance,
      });
    }
  }
  if (items.length < 2) return;

  const parents = items.map((_item, index) => index);
  const findRoot = (index: number): number => {
    let root = index;
    while (parents[root] !== root) root = parents[root];
    while (parents[index] !== index) {
      const next = parents[index];
      parents[index] = root;
      index = next;
    }
    return root;
  };
  const unite = (a: number, b: number): void => {
    const rootA = findRoot(a);
    const rootB = findRoot(b);
    if (rootA !== rootB) parents[rootB] = rootA;
  };
  const gapTolerance = 1.5;
  const cellSize = gapTolerance;
  const buckets = new Map<string, number[]>();
  const oversized: number[] = [];
  const maxCellsPerItem = 4096;
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index]!;
    const minCellX = Math.floor((item.min[0] - gapTolerance) / cellSize);
    const maxCellX = Math.floor((item.max[0] + gapTolerance) / cellSize);
    const minCellZ = Math.floor((item.min[2] - gapTolerance) / cellSize);
    const maxCellZ = Math.floor((item.max[2] + gapTolerance) / cellSize);
    const cellCount = (maxCellX - minCellX + 1) * (maxCellZ - minCellZ + 1);
    if (!Number.isSafeInteger(cellCount) || cellCount > maxCellsPerItem) {
      for (let other = 0; other < index; other += 1) {
        if (horizontalBoundsGap(item, items[other]!) <= gapTolerance) unite(index, other);
      }
      oversized.push(index);
      continue;
    }
    const candidates = new Set<number>(oversized);
    for (let x = minCellX; x <= maxCellX; x += 1) {
      for (let z = minCellZ; z <= maxCellZ; z += 1) {
        const bucket = buckets.get(`${x},${z}`);
        if (bucket) for (const other of bucket) candidates.add(other);
      }
    }
    for (const other of candidates) {
      if (horizontalBoundsGap(item, items[other]!) <= gapTolerance) unite(index, other);
    }
    for (let x = minCellX; x <= maxCellX; x += 1) {
      for (let z = minCellZ; z <= maxCellZ; z += 1) {
        const key = `${x},${z}`;
        const bucket = buckets.get(key);
        if (bucket) bucket.push(index);
        else buckets.set(key, [index]);
      }
    }
  }

  const grouped = new Map<number, GeometryCluster>();
  for (let index = 0; index < items.length; index += 1) {
    const root = findRoot(index);
    const item = items[index]!;
    let cluster = grouped.get(root);
    if (!cluster) {
      cluster = { ...emptyWorldBounds(), items: [], triangles: 0 };
      grouped.set(root, cluster);
    }
    cluster.items.push(item);
    cluster.triangles += item.triangles;
    includeWorldBounds(cluster, item);
  }
  const clusters = [...grouped.values()].sort((a, b) =>
    b.triangles - a.triangles
      || (b.max[0] - b.min[0]) * (b.max[2] - b.min[2]) - (a.max[0] - a.min[0]) * (a.max[2] - a.min[2]),
  );
  if (clusters.length < 2) return;
  const main = clusters[0]!;
  const detached = clusters.slice(1).filter((cluster) => {
    if (horizontalBoundsGap(main, cluster) <= gapTolerance) return false;
    // Ignore isolated decorative noise, but keep multi-piece kits even when each
    // individual item is small; their aggregate instance count is meaningful.
    return cluster.triangles / metrics.triangles >= 0.01 || cluster.items.length > 5;
  });
  const detachedTriangles = detached.reduce((sum, cluster) => sum + cluster.triangles, 0);
  const detachedInstances = detached.reduce((sum, cluster) => sum + cluster.items.length, 0);
  const detachedPercent = metrics.triangles > 0 ? detachedTriangles / metrics.triangles * 100 : 0;
  if (detached.length === 0 || (detachedPercent <= 5 && detachedInstances <= 5)) return;

  const center = (bounds: WorldBounds): [number, number, number] => [
    round((bounds.min[0] + bounds.max[0]) / 2),
    round((bounds.min[1] + bounds.max[1]) / 2),
    round((bounds.min[2] + bounds.max[2]) / 2),
  ];
  const detachedSummary = detached.map((cluster) =>
    `${cluster.items.length} instance(s) / ${cluster.triangles.toLocaleString('en-US')} triangles at [${center(cluster).join(', ')}]`,
  ).join('; ');
  const measuredPercent = round(detachedPercent);
  const finding = makeFinding(
    'L2_DETACHED_CLUSTERS', 'L2', 'WARN', detached.length,
    '≤ 5% of scene triangles and ≤ 5 detached mesh instances',
    `Detected ${detached.length} spatially detached geometry cluster(s); the scene may include an asset kit or forgotten objects placed aside.`,
    `Main cluster: ${main.items.length} instance(s) / ${main.triangles.toLocaleString('en-US')} triangles at [${center(main).join(', ')}]. Detached clusters: ${detachedSummary} (${measuredPercent}% of scene triangles).`,
  );
  finding.position = center(detached[0]!);
  finding.targets = {
    nodeNames: detached.flatMap((cluster) => cluster.items.map((item) => item.name)).slice(0, 10),
  };
  findings.push(finding);
}

interface WallFaceSample {
  center: Vector3;
  normal: Vector3;
  area: number;
}

interface SingleSidedWallNode {
  name: string;
  materialNames: string[];
  bounds: WorldBounds;
  wallArea: number;
  exposedArea: number;
  exposedPercent: number;
  exposedFaces: WallFaceSample[];
}

function primitiveTriangleIndices(primitive: Primitive, triangleIndex: number, indices: ArrayLike<number> | undefined): [number, number, number] | null {
  const indexAt = (index: number): number => indices ? Number(indices[index]) : index;
  switch (primitive.getMode()) {
    case 4:
      return [indexAt(triangleIndex * 3), indexAt(triangleIndex * 3 + 1), indexAt(triangleIndex * 3 + 2)];
    case 5:
      return triangleIndex % 2 === 0
        ? [indexAt(triangleIndex), indexAt(triangleIndex + 1), indexAt(triangleIndex + 2)]
        : [indexAt(triangleIndex + 1), indexAt(triangleIndex), indexAt(triangleIndex + 2)];
    case 6:
      return [indexAt(0), indexAt(triangleIndex + 1), indexAt(triangleIndex + 2)];
    default:
      return null;
  }
}

function worldTriangle(primitive: Primitive, positions: ArrayLike<number>, indices: ArrayLike<number> | undefined, triangle: number, matrix: Matrix4): [Vector3, Vector3, Vector3] | null {
  const corners = primitiveTriangleIndices(primitive, triangle, indices);
  if (!corners) return null;
  const points = corners.map((index) => {
    const offset = index * 3;
    return new Vector3(Number(positions[offset]), Number(positions[offset + 1]), Number(positions[offset + 2])).applyMatrix4(matrix);
  });
  if (!points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z))) return null;
  return points as [Vector3, Vector3, Vector3];
}

function buildNodeBvh(node: Node, matrices: Matrix4[], triangleCount: number): MeshBVH | null {
  const mesh = node.getMesh();
  if (!mesh || triangleCount <= 0) return null;
  const positions = new Float32Array(triangleCount * 9);
  const indices = new Uint32Array(triangleCount * 3);
  let triangleOffset = 0;
  for (const primitive of mesh.listPrimitives()) {
    const accessor = primitive.getAttribute('POSITION');
    const source = decodedAccessorArray(accessor);
    if (!source) continue;
    const indexArray = primitive.getIndices()?.getArray() ?? undefined;
    const primitiveTriangleCount = countTriangles(primitive);
    for (const matrix of matrices) {
      for (let triangle = 0; triangle < primitiveTriangleCount; triangle += 1) {
        const points = worldTriangle(primitive, source, indexArray, triangle, matrix);
        if (!points) continue;
        for (let corner = 0; corner < 3; corner += 1) {
          const point = points[corner]!;
          const vertex = triangleOffset * 3 + corner;
          positions[vertex * 3] = point.x;
          positions[vertex * 3 + 1] = point.y;
          positions[vertex * 3 + 2] = point.z;
          indices[vertex] = vertex;
        }
        triangleOffset += 1;
      }
    }
  }
  if (triangleOffset === 0) return null;
  const usedPositions = triangleOffset === triangleCount ? positions : positions.subarray(0, triangleOffset * 9);
  const usedIndices = triangleOffset === triangleCount ? indices : indices.subarray(0, triangleOffset * 3);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(usedPositions, 3));
  geometry.setIndex(new BufferAttribute(usedIndices, 1));
  geometry.computeBoundingBox();
  return new MeshBVH(geometry, { targetLeafSize: 12 });
}

function checkSingleSidedWalls(document: Document, findings: Finding[]): void {
  const maximumSamplesPerNode = 512;
  const maximumTrianglesPerBvh = 1_000_000;
  const maximumRaySamples = 8192;
  const suspicious: SingleSidedWallNode[] = [];
  const skippedNodes: Array<{ name: string; bounds: WorldBounds }> = [];
  let totalRaySamples = 0;

  for (const node of activeSceneNodes(document)) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const matrices = [...worldInstanceMatrices(node)];
    if (matrices.length === 0) continue;
    const nodeBounds = emptyWorldBounds();
    let triangleCount = 0;
    let verticalArea = 0;
    let sampledFaceCount = 0;
    let randomSeed = 0x6d2b79f5;
    const faceSamples: WallFaceSample[] = [];
    const materialNames = new Set<string>();

    for (const primitive of mesh.listPrimitives()) {
      const accessor = primitive.getAttribute('POSITION');
      const positions = decodedAccessorArray(accessor);
      if (!accessor || !positions) continue;
      const bounds = accessorBounds(accessor);
      const primitiveTriangles = countTriangles(primitive);
      if (!bounds || primitiveTriangles <= 0) continue;
      triangleCount += primitiveTriangles * matrices.length;
      for (const matrix of matrices) includeWorldBounds(nodeBounds, transformBounds(bounds, matrix));
      if (primitive.getMaterial()?.getDoubleSided() ?? false) continue;
      materialNames.add(primitive.getMaterial()?.getName() || '(default material)');
      const indices = primitive.getIndices()?.getArray() ?? undefined;
      for (const matrix of matrices) {
        for (let triangle = 0; triangle < primitiveTriangles; triangle += 1) {
          const points = worldTriangle(primitive, positions, indices, triangle, matrix);
          if (!points) continue;
          const edgeA = points[1].clone().sub(points[0]);
          const edgeB = points[2].clone().sub(points[0]);
          const normal = edgeA.clone().cross(edgeB);
          const area = normal.length() * 0.5;
          if (!Number.isFinite(area) || area <= 1e-8) continue;
          normal.normalize();
          if (Math.abs(normal.y) >= 0.35) continue;
          verticalArea += area;
          sampledFaceCount += 1;
          const sample: WallFaceSample = {
            center: points[0].clone().add(points[1]).add(points[2]).multiplyScalar(1 / 3),
            normal,
            area,
          };
          if (faceSamples.length < maximumSamplesPerNode) {
            faceSamples.push(sample);
          } else {
            randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0;
            const replacement = randomSeed % sampledFaceCount;
            if (replacement < maximumSamplesPerNode) faceSamples[replacement] = sample;
          }
        }
      }
    }
    if (verticalArea < 2 || nodeBounds.max[1] - nodeBounds.min[1] < 1.5 || faceSamples.length === 0) continue;
    if (triangleCount > maximumTrianglesPerBvh || totalRaySamples >= maximumRaySamples) {
      skippedNodes.push({ name: node.getName() || '(unnamed mesh node)', bounds: nodeBounds });
      continue;
    }
    const bvh = buildNodeBvh(node, matrices, triangleCount);
    if (!bvh) continue;
    const rayLimit = Math.min(faceSamples.length, maximumRaySamples - totalRaySamples);
    let checkedArea = 0;
    let exposedArea = 0;
    const exposedFaces: WallFaceSample[] = [];
    for (const face of faceSamples.slice(0, rayLimit)) {
      totalRaySamples += 1;
      checkedArea += face.area;
      const ray = new Ray(face.center.clone().addScaledVector(face.normal, 0.005), face.normal.clone().negate());
      if (!bvh.raycastFirst(ray, DoubleSide, 0.05, 0.6)) {
        exposedArea += face.area;
        exposedFaces.push(face);
      }
    }
    const exposedPercent = checkedArea > 0 ? exposedArea / checkedArea * 100 : 0;
    if (exposedPercent < 10) continue;
    suspicious.push({
      name: node.getName() || '(unnamed mesh node)',
      materialNames: [...materialNames].slice(0, 10),
      bounds: nodeBounds,
      wallArea: verticalArea,
      exposedArea: verticalArea * exposedPercent / 100,
      exposedPercent,
      exposedFaces: exposedFaces.sort((a, b) => b.area - a.area).slice(0, 5),
    });
  }

  if (skippedNodes.length > 0) {
    const first = skippedNodes[0]!;
    const center: [number, number, number] = [
      round((first.bounds.min[0] + first.bounds.max[0]) / 2),
      round((first.bounds.min[1] + first.bounds.max[1]) / 2),
      round((first.bounds.min[2] + first.bounds.max[2]) / 2),
    ];
    const finding = makeFinding(
      'L3_SINGLE_SIDED_ANALYSIS_LIMIT', 'L3', 'WARN', skippedNodes.length,
      `${maximumTrianglesPerBvh.toLocaleString('en-US')} triangles per mesh node; ${maximumRaySamples.toLocaleString('en-US')} reverse-side rays per scene`,
      `The single-sided wall check could not verify ${skippedNodes.length} large structural mesh node(s) within its safe geometry budget.`,
      `Unverified nodes: ${skippedNodes.slice(0, 5).map((item) => {
        const point = [0, 1, 2].map((axis) => round((item.bounds.min[axis]! + item.bounds.max[axis]!) / 2));
        return `${item.name} at [${point.join(', ')}]`;
      }).join('; ')}. Split very large meshes or run a more focused check.`,
    );
    finding.position = center;
    finding.targets = { nodeNames: skippedNodes.slice(0, 10).map((item) => item.name) };
    findings.push(finding);
  }
  if (suspicious.length === 0) return;

  suspicious.sort((a, b) => b.exposedArea - a.exposedArea);
  const exposedArea = suspicious.reduce((sum, item) => sum + item.exposedArea, 0);
  const totalWallArea = suspicious.reduce((sum, item) => sum + item.wallArea, 0);
  const details = suspicious.slice(0, 5).map((item) => {
    const center = [0, 1, 2].map((axis) => round((item.bounds.min[axis]! + item.bounds.max[axis]!) / 2));
    const samples = item.exposedFaces.map((face) => `[${[face.center.x, face.center.y, face.center.z].map(round).join(', ')}]`).join(', ');
    return `${item.name}: ${round(item.exposedPercent)}% exposed (${round(item.exposedArea)} / ${round(item.wallArea)} m²), node center [${center.join(', ')}]${samples ? `, sample points ${samples}` : ''}`;
  }).join('; ');
  const significantExposure = exposedArea >= 5 || suspicious.some((item) => item.exposedPercent >= 50);
  const finding = makeFinding(
    'L3_SINGLE_SIDED_WALLS', 'L3', significantExposure ? 'ERROR' : 'WARN',
    `${suspicious.length} node(s); ${round(exposedArea)} / ${round(totalWallArea)} m² sampled open`,
    '< 10% reverse-side rays entering open space for each node',
    `Found ${suspicious.length} large vertical single-sided mesh node(s) with open space behind their reverse faces.${significantExposure ? ' The exposed area is large enough to make walls invisible from gameplay space.' : ''}`,
    `Affected nodes (up to 5): ${details}. Reverse rays were checked against the complete mesh node; backed surfaces within 0.05–0.6 m are excluded. Add thickness/backfaces or enable double-sided on these materials.`,
  );
  const first = suspicious[0]!;
  finding.position = [
    round((first.bounds.min[0] + first.bounds.max[0]) / 2),
    round((first.bounds.min[1] + first.bounds.max[1]) / 2),
    round((first.bounds.min[2] + first.bounds.max[2]) / 2),
  ];
  finding.targets = {
    nodeNames: suspicious.slice(0, 10).map((item) => item.name),
    materialNames: [...new Set(suspicious.flatMap((item) => item.materialNames))].slice(0, 10),
  };
  findings.push(finding);
}

function nodePath(node: Node): string {
  const parts: string[] = [];
  let cursor: Node | null = node;
  while (cursor) {
    parts.push(cursor.getName() || '(unnamed)');
    cursor = cursor.getParentNode();
  }
  return parts.reverse().join('/');
}

function largestNodesOnAxis(document: Document, axis: 0 | 1 | 2): Array<{
  name: string;
  path: string;
  size: number;
  min: [number, number, number];
  max: [number, number, number];
  position: [number, number, number];
  boundsSize: [number, number, number];
}> {
  const sizes: Array<{
    name: string;
    path: string;
    size: number;
    min: [number, number, number];
    max: [number, number, number];
    position: [number, number, number];
    boundsSize: [number, number, number];
  }> = [];
  for (const node of activeSceneNodes(document)) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const bounds = emptyWorldBounds();
    for (const primitive of mesh.listPrimitives()) {
      const accessor = primitive.getAttribute('POSITION');
      const local = accessor ? accessorBounds(accessor) : null;
      if (!local) continue;
      for (const matrix of worldInstanceMatrices(node)) includeWorldBounds(bounds, transformBounds(local, matrix));
    }
    if (!Number.isFinite(bounds.min[axis]) || !Number.isFinite(bounds.max[axis])) continue;
    sizes.push({
      name: node.getName() || '(unnamed mesh node)',
      path: nodePath(node),
      size: bounds.max[axis] - bounds.min[axis],
      min: [round(bounds.min[0]), round(bounds.min[1]), round(bounds.min[2])],
      max: [round(bounds.max[0]), round(bounds.max[1]), round(bounds.max[2])],
      position: [
        round((bounds.min[0] + bounds.max[0]) / 2),
        round((bounds.min[1] + bounds.max[1]) / 2),
        round((bounds.min[2] + bounds.max[2]) / 2),
      ],
      boundsSize: [
        round(bounds.max[0] - bounds.min[0]),
        round(bounds.max[1] - bounds.min[1]),
        round(bounds.max[2] - bounds.min[2]),
      ],
    });
  }
  return sizes
    .sort((a, b) => b.size - a.size || a.name.localeCompare(b.name))
    .slice(0, 5);
}

function checkBounds(document: Document, metrics: SceneMetrics, profile: PolicyProfile, findings: Finding[]): void {
  if (metrics.activeNodes === 0 || metrics.triangles === 0) {
    findings.push(makeFinding(
      'L2_NO_ACTIVE_GEOMETRY', 'L2', 'ERROR', metrics.activeNodes, 'triangle geometry in the active scene',
      'The active scene contains no visible triangle geometry.', 'Add visible geometry to the active glTF scene.',
    ));
  }

  const largestDimension = Math.max(...metrics.boundsMeters.size);
  if (metrics.triangles > 0 && largestDimension <= 0) {
    findings.push(makeFinding(
      'L2_DEGENERATE_GEOMETRY', 'L2', 'ERROR', metrics.triangles, 'geometry with a non-zero extent',
      'The active scene has triangles but all vertices coincide or have zero scale.',
      'Check POSITION arrays, node scale and export settings; a zero-size scene cannot be a game asset.',
    ));
  }

  if (profile.checks.scale) {
    const axes = [
      { name: 'X', index: 0, limit: profile.boundsMeters.maxX },
      { name: 'Y', index: 1, limit: profile.boundsMeters.maxY },
      { name: 'Z', index: 2, limit: profile.boundsMeters.maxZ },
    ] as const;
    for (const axis of axes) {
      const measured = metrics.boundsMeters.size[axis.index];
      if (measured > axis.limit) {
        const largest = largestNodesOnAxis(document, axis.index);
        findings.push(makeFinding(
          `L2_BOUNDS_${axis.name}`, 'L2', 'ERROR', roundEvidence(measured), axis.limit,
          `Scene size on axis ${axis.name} exceeds the allowed bound.`,
          `Reduce the scene on axis ${axis.name} or choose a profile with larger bounds. Largest nodes on this axis: ${largest.map((node) => `${node.name} (${round(node.size)} m, bbox [${node.min.join(', ')}]–[${node.max.join(', ')}])`).join(', ')}.`,
          largest.length > 0 ? {
            nodeNames: largest.map((node) => node.name),
            nodeBounds: largest.map((node) => ({
              name: node.name,
              path: node.path,
              min: node.min,
              max: node.max,
              position: node.position,
              size: node.boundsSize,
            })),
          } : undefined,
        ));
      }
    }
  }

  const currentMinY = metrics.boundsMeters.min[1];
  const groundLimit = profile.boundsMeters.maxGroundOffsetMeters;
  if (profile.checks.pivot && Math.abs(currentMinY) > groundLimit) {
    const severity: Finding['severity'] = Math.abs(currentMinY) > groundLimit * 4 ? 'ERROR' : 'WARN';
    const direction = currentMinY > 0 ? 'above' : 'below';
    const suggestedOffsetY = roundEvidence(-currentMinY);
    const rootNodes = activeSceneNodes(document)
      .filter((node) => node.getParentNode() === null && node.getName())
      .map((node) => node.getName())
      .slice(0, 5);
    findings.push(makeFinding(
      'L2_GROUND_ALIGNMENT', 'L2', severity, roundEvidence(currentMinY), groundLimit,
      `The scene bottom is ${Math.abs(roundEvidence(currentMinY))} m ${direction} Y = 0.`,
      `Suggested root offset: translate root by ${suggestedOffsetY >= 0 ? '+' : ''}${suggestedOffsetY} m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.`,
      rootNodes.length > 0 ? { nodeNames: rootNodes } : undefined,
    ));
  }

  if (profile.checks.pivot && profile.pivotNodeName) {
    const pivotNodes = activeSceneNodes(document).filter((node) => node.getName() === profile.pivotNodeName);
    if (pivotNodes.length !== 1) {
      findings.push(makeFinding(
        pivotNodes.length === 0 ? 'L2_PIVOT_NODE_MISSING' : 'L2_PIVOT_NODE_DUPLICATE', 'L2', 'ERROR', pivotNodes.length, 1,
        `The profile requires exactly one pivot node named ${profile.pivotNodeName}.`,
        'Add one node with the exact name to the active scene or update pivotNodeName in the profile.',
      ));
    } else {
      const pivot = pivotNodes[0].getWorldTranslation();
      const expected: [number, number, number] = [
        (metrics.boundsMeters.min[0] + metrics.boundsMeters.max[0]) / 2,
        metrics.boundsMeters.min[1],
        (metrics.boundsMeters.min[2] + metrics.boundsMeters.max[2]) / 2,
      ];
      const offset = Math.hypot(pivot[0] - expected[0], pivot[1] - expected[1], pivot[2] - expected[2]);
      const pivotLimit = profile.boundsMeters.maxPivotOffsetMeters;
      if (offset > pivotLimit) {
        const severity: Finding['severity'] = offset > pivotLimit * 4 ? 'ERROR' : 'WARN';
        findings.push(makeFinding(
          'L2_PIVOT_OFFSET', 'L2', severity, roundEvidence(offset), pivotLimit,
          `Pivot ${profile.pivotNodeName} is offset from the center of the model base.`,
          'Move the pivot to the center of the bottom support plane or adjust the profile tolerance.',
        ));
      }
    }
  }

  const largestAllowed = Math.max(profile.boundsMeters.maxX, profile.boundsMeters.maxY, profile.boundsMeters.maxZ);
  if (profile.checks.aiScaleWarning && largestDimension >= 0.5 && largestDimension <= 2.0) {
    const rootTargets = activeSceneNodes(document)
      .filter((node) => node.getParentNode() === null && node.getName())
      .map((node) => node.getName())
      .slice(0, 3);
    findings.push(makeFinding(
      'L2_NORMALIZED_AI_SCALE', 'L2', 'WARN', roundEvidence(largestDimension), 'real-world meters above the 0.5-2.0 m normalized envelope',
      `The asset fits inside a ${roundEvidence(largestDimension)} m envelope. AI generators often export normalized [-1, 1] geometry; this may be a unit-scale mistake rather than an intentionally small prop.`,
      'Confirm the intended size. If the source was normalized, scale it to real-world meters before cleanup and engine import.',
      rootTargets.length > 0 ? { nodeNames: rootTargets } : undefined,
    ));
  }
  if (profile.checks.scale && (largestDimension > largestAllowed * 100 || (largestDimension > 0 && largestDimension < profile.boundsMeters.minLargestDimensionMeters))) {
    const tooSmall = largestDimension > 0 && largestDimension < profile.boundsMeters.minLargestDimensionMeters;
    findings.push(makeFinding(
      'L2_SCALE_ANOMALY', 'L2', tooSmall ? 'ERROR' : 'WARN', roundEvidence(largestDimension),
      `expected dimensions around ${profile.boundsMeters.minLargestDimensionMeters}-${largestAllowed * 100} m`,
      tooSmall
        ? `Scene is ${roundEvidence(largestDimension)} m on its largest axis, below the profile minimum of ${profile.boundsMeters.minLargestDimensionMeters} m. AI generators often normalize models to ±1 m; scale them to meters before import.`
        : 'Scene dimensions look like an incorrect export scale.',
      'Check glTF units (meters), root node scale and the profile threshold.',
    ));
  }
  if (profile.checks.scale) checkBoundsOutliers(document, metrics, findings);
  checkDetachedClusters(document, metrics, findings);
}

function checkBoundsOutliers(document: Document, metrics: SceneMetrics, findings: Finding[]): void {
  if (metrics.triangles < 20 || Math.max(...metrics.boundsMeters.size) < 8) return;
  const nodes = activeSceneNodes(document);
  const samples: [number[], number[], number[]] = [[], [], []];
  const nodeBounds: Array<{
    name: string;
    path: string;
    triangles: number;
    min: [number, number, number];
    max: [number, number, number];
  }> = [];
  const sampleStride = Math.max(1, Math.ceil(metrics.triangles / 100_000));
  let triangleIndex = 0;

  for (const node of nodes) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const nodeBoundsEntry = {
      name: node.getName() || '(unnamed mesh node)',
      path: nodePath(node),
      triangles: 0,
      min: [Infinity, Infinity, Infinity] as [number, number, number],
      max: [-Infinity, -Infinity, -Infinity] as [number, number, number],
    };
    for (const primitive of mesh.listPrimitives()) {
      const accessor = primitive.getAttribute('POSITION');
      const positions = decodedAccessorArray(accessor);
      if (!accessor || !positions) continue;
      const indices = primitive.getIndices()?.getArray();
      const vertexCount = indices?.length ?? accessor.getCount();
      const primitiveTriangles = countTriangles(primitive);
      if (primitiveTriangles <= 0) continue;
      for (const instanceMatrix of worldInstanceMatrices(node)) {
        for (let vertex = 0; vertex < vertexCount; vertex += 1) {
          const sourceIndex = indices ? Number(indices[vertex]) : vertex;
          const point = new Vector3(
            Number(positions[sourceIndex * 3]),
            Number(positions[sourceIndex * 3 + 1]),
            Number(positions[sourceIndex * 3 + 2]),
          ).applyMatrix4(instanceMatrix);
          nodeBoundsEntry.min[0] = Math.min(nodeBoundsEntry.min[0], point.x);
          nodeBoundsEntry.min[1] = Math.min(nodeBoundsEntry.min[1], point.y);
          nodeBoundsEntry.min[2] = Math.min(nodeBoundsEntry.min[2], point.z);
          nodeBoundsEntry.max[0] = Math.max(nodeBoundsEntry.max[0], point.x);
          nodeBoundsEntry.max[1] = Math.max(nodeBoundsEntry.max[1], point.y);
          nodeBoundsEntry.max[2] = Math.max(nodeBoundsEntry.max[2], point.z);
        }
        nodeBoundsEntry.triangles += primitiveTriangles;
        for (let triangle = 0; triangle < primitiveTriangles; triangle += 1) {
          const local = primitiveTriangleIndices(primitive, triangle, indices ?? undefined);
          if (!local) continue;
          if (triangleIndex % sampleStride === 0) {
            const center = new Vector3();
            for (const sourceIndex of local) {
              center.add(new Vector3(
                Number(positions[sourceIndex * 3]),
                Number(positions[sourceIndex * 3 + 1]),
                Number(positions[sourceIndex * 3 + 2]),
              ).applyMatrix4(instanceMatrix));
            }
            center.multiplyScalar(1 / 3);
            samples[0].push(center.x);
            samples[1].push(center.y);
            samples[2].push(center.z);
          }
          triangleIndex += 1;
        }
      }
    }
    if (nodeBoundsEntry.triangles > 0 && Number.isFinite(nodeBoundsEntry.min[0])) nodeBounds.push(nodeBoundsEntry);
  }

  if (samples[0].length < 20) return;
  const percentile = (values: number[], fraction: number): number => {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))];
  };
  const coreMin = samples.map((axis) => percentile(axis, 0.02));
  const coreMax = samples.map((axis) => percentile(axis, 0.98));
  const insideCore = samples[0].reduce((count, x, index) => count + (
    x >= coreMin[0] && x <= coreMax[0]
    && samples[1][index] >= coreMin[1] && samples[1][index] <= coreMax[1]
    && samples[2][index] >= coreMin[2] && samples[2][index] <= coreMax[2] ? 1 : 0
  ), 0);
  const insidePercent = insideCore / samples[0].length;
  const coreSize = coreMax.map((value, axis) => value - coreMin[axis]);
  const coreLargest = Math.max(...coreSize);
  const sceneLargest = Math.max(...metrics.boundsMeters.size);
  if (insidePercent < 0.9 || coreLargest <= 0 || sceneLargest < coreLargest * 1.8) return;

  const expansionThreshold = Math.max(2, coreLargest * 0.5);
  const candidates = nodeBounds
    .filter((node) => node.triangles <= metrics.triangles * 0.1)
    .map((node) => {
      const expansions = [0, 1, 2].map((axis) => Math.max(coreMin[axis] - node.min[axis], node.max[axis] - coreMax[axis], 0));
      return { ...node, expansion: Math.max(...expansions) };
    })
    .filter((node) => node.expansion > expansionThreshold)
    .sort((a, b) => b.expansion - a.expansion)
    .slice(0, 5);
  if (candidates.length === 0) return;

  const describe = (node: typeof candidates[number]): string => {
    const position: [number, number, number] = [
      round((node.min[0] + node.max[0]) / 2),
      round((node.min[1] + node.max[1]) / 2),
      round((node.min[2] + node.max[2]) / 2),
    ];
    return `${node.name} at [${position.join(', ')}] (${node.triangles} triangles)`;
  };
  const first = candidates[0];
  const location: [number, number, number] = [
    round((first.min[0] + first.max[0]) / 2),
    round((first.min[1] + first.max[1]) / 2),
    round((first.min[2] + first.max[2]) / 2),
  ];
  const finding = makeFinding(
    'L2_BOUNDS_OUTLIER', 'L2', 'WARN', candidates.length, '0 nodes outside the compact geometry bounds',
    'A small part of the geometry expands the overall scene bounds well beyond its compact center.',
    `Outlier nodes: ${candidates.map(describe).join('; ')}. More than 90% of sampled triangle centers form a compact region.`,
    {
      nodeNames: candidates.map((node) => node.name),
      nodeBounds: candidates.map((node) => ({
        name: node.name,
        path: node.path,
        min: [round(node.min[0]), round(node.min[1]), round(node.min[2])],
        max: [round(node.max[0]), round(node.max[1]), round(node.max[2])],
        position: [
          round((node.min[0] + node.max[0]) / 2),
          round((node.min[1] + node.max[1]) / 2),
          round((node.min[2] + node.max[2]) / 2),
        ],
        size: [
          round(node.max[0] - node.min[0]),
          round(node.max[1] - node.min[1]),
          round(node.max[2] - node.min[2]),
        ],
      })),
    },
  );
  finding.position = location;
  findings.push(finding);
}
