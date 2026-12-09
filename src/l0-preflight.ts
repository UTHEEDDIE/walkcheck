import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { open, stat } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import type { AnalysisReport, Finding, LoadedProfile } from './types.js';
import { applyConfigToProfile, type ProjectConfig } from './config.js';
import { loadProfile } from './profile.js';
import { sanitizeForAgent } from './sanitize.js';

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

async function hashFile(path: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  return hash.digest('hex');
}

function finding(ruleId: string, measured: number | string, limit: number | string, message: string, hint: string): Finding {
  return { ruleId, layer: 'L0', severity: 'ERROR', measured, limit, message, hint };
}

function report(profile: LoadedProfile, source: string, sourceSha256: string | null, item: Finding, inputLimitMiB: number): AnalysisReport {
  return {
    version: '0.1.0',
    verdict: 'REJECT',
    source,
    sourceSha256,
    inputLimitMiB,
    profile: profile.profile.id,
    profileName: /[\u0400-\u04ff]/.test(profile.profile.name) ? profile.profile.id : profile.profile.name,
    profileSha256: profile.sha256,
    assetType: profile.profile.assetType,
    checksPerformed: ['L0'],
    profileBounds: profile.profile.boundsMeters,
    profileBudgets: profile.profile.budgets,
    metrics: null,
    findings: [sanitizeForAgent(item)],
    agentResults: [],
    stoppedAt: 'L0',
  };
}

/**
 * Fast L0 path. It deliberately imports only light modules so a missing file,
 * 0-byte GLB or invalid magic does not initialize three/navcat/gltf-validator.
 */
export async function preflightL0(
  scenePath: string,
  profileInput: string,
  options: { maxInputMiB?: number; config?: ProjectConfig | null } = {},
): Promise<AnalysisReport | null> {
  const loaded = await loadProfile(profileInput);
  applyConfigToProfile(loaded.profile, options.config ?? null);
  const absolute = resolve(scenePath);
  const sourceName = absolute.split(/[\\/]/).at(-1) ?? scenePath;
  const extension = extname(absolute).toLowerCase();
  const maxInputMiB = options.maxInputMiB ?? 256;
  const maxInputBytes = maxInputMiB * 1024 * 1024;
  if (extension !== '.glb' && extension !== '.gltf') {
    return report(loaded, sourceName, null, finding('L0_UNSUPPORTED_FORMAT', extension || '(no extension)', '.glb or .gltf', 'Only .glb and .gltf files are supported.', 'Export the scene as glTF 2.0.'), maxInputMiB);
  }
  let info;
  try {
    info = await stat(absolute);
  } catch {
    return report(loaded, sourceName, null, finding('L0_INPUT_UNREADABLE', scenePath, 'existing .glb or .gltf file', 'The scene file could not be read.', 'Check the path and file access permissions.'), maxInputMiB);
  }
  if (!info.isFile()) {
    return report(loaded, sourceName, null, finding('L0_INPUT_NOT_FILE', scenePath, 'scene file', 'The supplied path is not a file.', 'Provide a .glb or .gltf path.'), maxInputMiB);
  }
  if (info.size > maxInputBytes) {
    return report(loaded, sourceName, null, finding('L0_FILE_TOO_LARGE', info.size, maxInputBytes, `The file exceeds the configured ${maxInputMiB} MiB limit and will not be read.`, 'Increase the scene limit only when the computer has enough free memory.'), maxInputMiB);
  }
  const memoryStop = (): AnalysisReport | null => {
    // Header validation owns empty/truncated files; they need no working set.
    if (info.size < 20) return null;
    const headroomMiB = (() => {
      const parsed = Number(process.env.WALKCHECK_MEMORY_HEADROOM_MB);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 384;
    })();
    const workingSetMultiplier = (() => {
      const parsed = Number(process.env.WALKCHECK_WORKING_SET_MULTIPLIER);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 3;
    })();
    const availableBytes = typeof process.availableMemory === 'function' ? process.availableMemory() : 0;
    if (!Number.isFinite(availableBytes) || availableBytes <= 0) return null;
    const estimatedBytes = info.size * workingSetMultiplier + headroomMiB * 1024 * 1024;
    if (estimatedBytes <= availableBytes) return null;
    return report(loaded, sourceName, null, finding(
      'L0_MEMORY_BUDGET',
      Math.ceil(estimatedBytes / 1024 / 1024),
      Math.floor(availableBytes / 1024 / 1024),
      `The scene needs about ${Math.ceil(estimatedBytes / 1024 / 1024)} MiB of estimated working memory, but only ${Math.floor(availableBytes / 1024 / 1024)} MiB is available. It will not be read.`,
      'Close other applications or reduce the actual scene data; lowering the input limit does not create memory.',
    ), maxInputMiB);
  };
  if (extension === '.gltf') {
    // Small .gltf can be validated cheaply; large valid files fall through to
    // the full analyzer, which handles external resources and heap budgets.
    if (info.size <= 2 * 1024 * 1024) {
      const handle = await open(absolute, 'r');
      try {
        const bytes = new Uint8Array(await handle.readFile());
        try {
          const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes).replace(/^\uFEFF/, ''));
          if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return report(loaded, sourceName, sha256(bytes), finding('L0_GLTF_INVALID_JSON', info.size, 'JSON object root', 'The .gltf JSON root must be an object.', 'Fix the JSON structure and re-export.'), maxInputMiB);
          }
          const asset = (parsed as Record<string, unknown>).asset;
          const version = asset && typeof asset === 'object' && !Array.isArray(asset)
            ? (asset as Record<string, unknown>).version
            : undefined;
          if (version !== '2.0') {
            return report(loaded, sourceName, sha256(bytes), finding('L0_GLTF_INVALID_JSON', info.size, 'asset.version "2.0"', 'The .gltf file does not declare glTF asset.version 2.0.', 'Re-export the scene as glTF 2.0.'), maxInputMiB);
          }
        } catch (error) {
          return report(loaded, sourceName, sha256(bytes), finding('L0_GLTF_INVALID_JSON', info.size, 'valid JSON object', `The .gltf JSON could not be parsed: ${error instanceof Error ? error.message : String(error)}`, 'Open the .gltf in a JSON editor and fix the syntax before re-exporting.'), maxInputMiB);
        }
      } finally {
        await handle.close();
      }
    }
    return memoryStop();
  }

  const handle = await open(absolute, 'r');
  try {
    const header = Buffer.alloc(20);
    const read = await handle.read(header, 0, 20, 0);
    const bytes = header.subarray(0, read.bytesRead);
    if (bytes.length < 20 || bytes.readUInt32LE(0) !== 0x46546c67) {
      return report(loaded, sourceName, await hashFile(absolute), finding('L0_GLB_INVALID_HEADER', info.size, '>= 20 bytes and magic "glTF" version 2', `The GLB header is invalid (${info.size} bytes). An empty, truncated or non-GLB file has no parseable glTF JSON chunk.`, 'Export the file again as GLB 2.0.'), maxInputMiB);
    }
    if (bytes.readUInt32LE(4) !== 2) {
      return report(loaded, sourceName, await hashFile(absolute), finding('L0_GLB_VERSION', bytes.readUInt32LE(4), 2, 'Only glTF 2.0 GLB files are supported.', 'Re-export as glTF 2.0.'), maxInputMiB);
    }
    if (bytes.readUInt32LE(8) !== info.size) {
      return report(loaded, sourceName, await hashFile(absolute), finding('L0_GLB_LENGTH_MISMATCH', info.size, bytes.readUInt32LE(8), 'The GLB header length does not match the actual file size.', 'Truncated download or bad exporter; re-export and verify the file size.'), maxInputMiB);
    }
    const chunkLength = bytes.readUInt32LE(12);
    const chunkType = bytes.readUInt32LE(16);
    if (chunkType !== 0x4e4f534a || chunkLength < 2 || 20 + chunkLength > info.size) {
      return report(loaded, sourceName, await hashFile(absolute), finding('L0_GLB_CHUNK', info.size, 'complete JSON chunk type 0x4E4F534A immediately after the header', 'The GLB header is valid, but the first chunk is not a complete glTF JSON chunk.', 'Re-export the GLB; do not truncate the file or change chunk order.'), maxInputMiB);
    }
  } finally {
    await handle.close();
  }
  return memoryStop();
}
