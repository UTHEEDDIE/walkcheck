import { mkdir, readFile, stat } from 'node:fs/promises';
import { statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { delimiter, dirname, extname, isAbsolute, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { AgentLaunchError } from './agent-report.js';

export type TextureMode = 'keep' | 'ktx2' | 'webp';

export interface OptimizeOptions {
  inputPath: string;
  outputPath: string;
  textures?: TextureMode;
  simplify?: number;
  force?: boolean;
  gltfpackPath?: string;
  verbose?: boolean;
}

export interface OptimizeResult {
  inputPath: string;
  outputPath: string;
  /** Main file plus local external resources when the scene is .gltf. */
  inputBytes: number;
  /** Main file plus local external resources when the scene is .gltf. */
  outputBytes: number;
  tool: 'native' | 'wasm';
  command: string;
  stdout: string;
  stderr: string;
  textureNote: string | null;
}

interface GltfpackTool {
  command: string;
  args: string[];
  kind: 'native' | 'wasm';
  label: string;
}

const requireFromHere = createRequire(import.meta.url);

function pathCandidates(name: string): string[] {
  if (process.platform !== 'win32') return [name];
  return [`${name}.exe`, name];
}

function findOnPath(name: string): string | null {
  const directories = (process.env.PATH ?? '').split(delimiter).filter(Boolean);
  for (const directory of directories) {
    for (const candidate of pathCandidates(name)) {
      const path = resolve(directory, candidate);
      // npm's .bin shims are not native binaries. They cannot be spawned
      // directly on Windows and never support texture compression.
      if (path.includes(`${sep}node_modules${sep}.bin${sep}`)) continue;
      try {
        const info = statSync(path);
        if (info.isFile()) return path;
      } catch {
        // Keep looking.
      }
    }
  }
  return null;
}

function resolveGltfpack(explicitPath?: string): GltfpackTool {
  if (explicitPath !== undefined) {
    const path = isAbsolute(explicitPath) ? explicitPath : resolve(process.cwd(), explicitPath);
    try {
      const info = statSync(path);
      if (!info.isFile()) throw new Error('not a file');
    } catch {
      throw new AgentLaunchError('LAUNCH_ERROR', `gltfpack was not found at ${path}.`);
    }
    return { command: path, args: [], kind: 'native', label: path };
  }

  const onPath = findOnPath('gltfpack');
  if (onPath) {
    return { command: onPath, args: [], kind: 'native', label: onPath };
  }

  try {
    const cliPath = resolve(dirname(requireFromHere.resolve('gltfpack/package.json')), 'cli.js');
    return { command: process.execPath, args: [cliPath], kind: 'wasm', label: 'npm gltfpack (WebAssembly)' };
  } catch {
    throw new AgentLaunchError(
      'LAUNCH_ERROR',
      'gltfpack was not found. Install a native gltfpack binary from https://github.com/zeux/meshoptimizer/releases or run npm install in this checkout.',
    );
  }
}

function localResourcePath(uri: string, baseDirectory: string): string | null {
  if (!uri || /^data:/i.test(uri) || /^\/\//.test(uri)) return null;
  if (/^[a-z][a-z\d+.-]*:/i.test(uri) && !/^[a-zA-Z]:[\\/]/.test(uri)) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(uri);
  } catch {
    decoded = uri;
  }
  const clean = decoded.split(/[?#]/, 1)[0] ?? decoded;
  if (!clean) return null;
  return isAbsolute(clean) || /^[a-zA-Z]:[\\/]/.test(clean)
    ? clean
    : resolve(baseDirectory, clean.replace(/\\/g, '/'));
}

/** A .gltf scene is only a JSON file; count its local buffers and images too. */
async function sceneTotalBytes(path: string): Promise<number> {
  const info = await stat(path).catch(() => null);
  if (!info || !info.isFile()) return 0;
  let total = info.size;
  if (extname(path).toLowerCase() !== '.gltf') return total;

  let json: Record<string, unknown>;
  try {
    json = JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, '')) as Record<string, unknown>;
  } catch {
    return total;
  }
  const seen = new Set<string>();
  for (const key of ['buffers', 'images'] as const) {
    const list = json[key];
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const uri = (item as Record<string, unknown>).uri;
      if (typeof uri !== 'string') continue;
      const resource = localResourcePath(uri, dirname(path));
      if (!resource || seen.has(resource)) continue;
      seen.add(resource);
      const resourceInfo = await stat(resource).catch(() => null);
      if (resourceInfo?.isFile()) total += resourceInfo.size;
    }
  }
  return total;
}

export async function optimizeScene(options: OptimizeOptions): Promise<OptimizeResult> {
  const inputPath = resolve(options.inputPath);
  const outputPath = resolve(options.outputPath);
  if (inputPath === outputPath) {
    throw new AgentLaunchError('INVALID_ARGUMENT', 'The optimized output must be a different file from the input scene.');
  }
  if (process.platform === 'win32' && inputPath.toLowerCase() === outputPath.toLowerCase()) {
    throw new AgentLaunchError('INVALID_ARGUMENT', 'The optimized output must be a different file from the input scene.');
  }
  const inputInfo = await stat(inputPath).catch(() => null);
  if (!inputInfo || !inputInfo.isFile()) {
    throw new AgentLaunchError('INPUT_UNREADABLE', `The input scene could not be read: ${inputPath}`);
  }
  const existingOutputInfo = await stat(outputPath).catch(() => null);
  if (existingOutputInfo && inputInfo.ino !== 0
    && existingOutputInfo.dev === inputInfo.dev && existingOutputInfo.ino === inputInfo.ino) {
    throw new AgentLaunchError('INVALID_ARGUMENT', 'The optimized output must be a different file from the input scene.');
  }
  if (!['.glb', '.gltf'].includes(extname(inputPath).toLowerCase())) {
    throw new AgentLaunchError('UNSUPPORTED_FORMAT', 'The input scene must be a .glb or .gltf file.');
  }
  if (!['.glb', '.gltf'].includes(extname(outputPath).toLowerCase())) {
    throw new AgentLaunchError('INVALID_ARGUMENT', 'The optimized output must use a .glb or .gltf extension.');
  }
  if (options.textures !== undefined && !['keep', 'ktx2', 'webp'].includes(options.textures)) {
    throw new AgentLaunchError('INVALID_ARGUMENT', '--textures must be keep, ktx2, or webp.');
  }
  if (options.simplify !== undefined && (!Number.isFinite(options.simplify) || options.simplify <= 0 || options.simplify >= 1)) {
    throw new AgentLaunchError('INVALID_ARGUMENT', '--simplify must be a number greater than 0 and less than 1.');
  }
  const outputExists = existingOutputInfo !== null;
  if (outputExists && !options.force) {
    throw new AgentLaunchError('INVALID_ARGUMENT', `The output already exists: ${outputPath}. Pass --force to overwrite it.`);
  }

  const tool = resolveGltfpack(options.gltfpackPath);
  const textures = options.textures ?? 'keep';
  if (textures !== 'keep' && tool.kind === 'wasm') {
    throw new AgentLaunchError(
      'LAUNCH_ERROR',
      'Texture compression requires a native gltfpack build. The npm gltfpack package is WebAssembly-only. Download a native binary from https://github.com/zeux/meshoptimizer/releases or pass --gltfpack <path>.',
    );
  }

  const args = [
    '-i', inputPath,
    '-o', outputPath,
    '-cc',
    '-kn',
    '-km',
    '-ke',
  ];
  if (options.simplify !== undefined) args.push('-si', String(options.simplify));
  if (textures === 'ktx2') args.push('-tc');
  if (textures === 'webp') args.push('-tw');
  if (options.verbose) args.push('-v');

  await mkdir(dirname(outputPath), { recursive: true });
  const result = spawnSync(tool.command, [...tool.args, ...args], {
    cwd: process.cwd(),
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) {
    throw new AgentLaunchError('LAUNCH_ERROR', `Could not start gltfpack: ${result.error.message}`);
  }
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new AgentLaunchError('LAUNCH_ERROR', `gltfpack failed with exit code ${result.status}${detail ? `: ${detail}` : '.'}`);
  }
  const outputInfo = await stat(outputPath).catch(() => null);
  if (!outputInfo || !outputInfo.isFile() || outputInfo.size === 0) {
    throw new AgentLaunchError('LAUNCH_ERROR', `gltfpack did not write a valid output file: ${outputPath}`);
  }

  return {
    inputPath,
    outputPath,
    inputBytes: await sceneTotalBytes(inputPath),
    outputBytes: await sceneTotalBytes(outputPath),
    tool: tool.kind,
    command: [tool.label, ...args].join(' '),
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    textureNote: textures === 'ktx2'
      ? 'KTX2 textures require KHR_texture_basisu support in the engine. The built-in report viewer does not decode KTX2; Walkcheck may report texture-format warnings on KTX2 output.'
      : textures === 'webp'
        ? 'WebP textures use EXT_texture_webp. Verify engine support; the report viewer can display them in current browsers.'
        : null,
  };
}
