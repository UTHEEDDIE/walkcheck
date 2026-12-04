import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { readFile, realpath, stat } from 'node:fs/promises';
import { Writable } from 'node:stream';
import { dirname, extname, isAbsolute, posix, relative, resolve, sep } from 'node:path';
import { DEFAULT_MAX_INPUT_MIB, MAX_CONFIGURED_INPUT_MIB } from './analysis.js';
import { makeMarkdownRepairReport, writeReportPackageStream, type ReportPackageSourceFile } from './report-package.js';
import { PORTABLE_REPORT_PACKAGE_FILES } from './package-launcher.js';

const PORT = 4173;

export interface ServeOptions {
  openBrowser?: boolean;
  maxInputMiB?: number;
}

const MIB = 1024 * 1024;
const MAX_BROWSER_PREVIEW_BYTES = 512 * MIB;

function inside(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

async function fileSha256(path: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  return hash.digest('hex');
}

function archiveResourceName(uri: string): string {
  let name = uri.split(/[?#]/, 1)[0] ?? uri;
  try { name = decodeURIComponent(name); } catch { throw new Error(`Resource URI has invalid percent encoding: ${uri}`); }
  name = posix.normalize(name.replace(/\\/g, '/'));
  const parts = name.split('/');
  if (!name || name === '.' || name === '..' || name.startsWith('../') || name.startsWith('/') || name.includes('\0')
    || parts.some((part) => !part || part === '.' || part === '..' || part.endsWith('.') || part.endsWith(' ') || /[<>:"|?*\u0000-\u001f]/.test(part))) {
    throw new Error(`Resource URI is not safe to place in the ZIP package: ${uri}`);
  }
  return name;
}

function openBrowser(url: string): void {
  let command: string;
  let args: string[];
  if (process.platform === 'win32') {
    command = 'cmd.exe';
    args = ['/c', 'start', '', url];
  } else if (process.platform === 'darwin') {
    command = 'open';
    args = [url];
  } else {
    command = 'xdg-open';
    args = [url];
  }
  const child = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: true });
  child.on('error', () => undefined);
  child.unref();
}

export async function serveOutput(directory: string, scenePath?: string, options: ServeOptions = {}): Promise<void> {
  const maxInputMiB = options.maxInputMiB ?? DEFAULT_MAX_INPUT_MIB;
  if (!Number.isInteger(maxInputMiB) || maxInputMiB < 1 || maxInputMiB > MAX_CONFIGURED_INPUT_MIB) {
    throw new Error(`--max-input-mib must be a whole number from 1 to ${MAX_CONFIGURED_INPUT_MIB}.`);
  }
  const maxInputBytes = maxInputMiB * MIB;
  const root = await realpath(resolve(directory));
  const reportPath = resolve(root, 'report.html');
  const reportRealPath = await realpath(reportPath);
  if (!inside(root, reportRealPath)) throw new Error('report.html находится за пределами папки отчёта.');
  const reportInfo = await stat(reportRealPath);
  if (!reportInfo.isFile()) throw new Error(`В папке нет файла report.html: ${root}`);
  let sceneRealPath: string | null = null;
  let sceneDirectory: string | null = null;
  let sceneExtension: string | null = null;
  let sceneSize = 0;
  let sceneSourceSha256: string | null = null;
  let sceneAndResourcesSize = 0;
  const allowedSceneAssets = new Map<string, string>();
  const packagedSceneAssets = new Map<string, { filePath: string; uri: string; expectedSha256?: string }>();
  const packageIntegrityProblems: string[] = [];
  if (scenePath) {
    const sceneCandidate = resolve(scenePath);
    sceneExtension = extname(sceneCandidate).toLowerCase();
    if (sceneExtension !== '.glb' && sceneExtension !== '.gltf') throw new Error('Параметр --scene поддерживает файлы .glb и .gltf.');
    sceneRealPath = await realpath(sceneCandidate);
    sceneDirectory = await realpath(dirname(sceneRealPath));
    const sceneInfo = await stat(sceneRealPath);
    if (!sceneInfo.isFile()) throw new Error(`Сцена не является файлом: ${sceneRealPath}`);
    if (sceneInfo.size === 0 || sceneInfo.size > maxInputBytes) throw new Error(`Размер сцены должен быть больше 0 и не превышать установленный лимит ${maxInputMiB} МиБ.`);
    sceneSize = sceneInfo.size;
    sceneAndResourcesSize = sceneInfo.size;

    const reportJsonPath = resolve(root, 'report.json');
    const reportJsonRealPath = await realpath(reportJsonPath);
    if (!inside(root, reportJsonRealPath)) throw new Error('report.json находится за пределами папки отчёта.');
    const reportJson = JSON.parse(await readFile(reportJsonRealPath, 'utf8')) as { source?: unknown; sourceSha256?: unknown; sourceResources?: unknown };
    if (typeof reportJson.source === 'string' && extname(reportJson.source).toLowerCase() !== sceneExtension) {
      throw new Error('Расширение сцены из --scene не совпадает с исходным файлом в report.json.');
    }
    if (typeof reportJson.sourceSha256 !== 'string' || !/^[a-f\d]{64}$/i.test(reportJson.sourceSha256)) {
      throw new Error('В report.json нет корректной SHA-256 подписи сцены; повторите анализ и затем запустите serve.');
    }
    sceneSourceSha256 = reportJson.sourceSha256.toLowerCase();
    const sourceResourceHashes = new Map<string, string>();
    if (Array.isArray(reportJson.sourceResources)) {
      for (const [index, value] of reportJson.sourceResources.entries()) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
          packageIntegrityProblems.push(`Invalid resource-hash record at index ${index}.`);
          continue;
        }
        const resource = value as { uri?: unknown; sha256?: unknown };
        if (typeof resource.uri !== 'string' || typeof resource.sha256 !== 'string' || !/^[a-f\d]{64}$/i.test(resource.sha256)) {
          packageIntegrityProblems.push(`Invalid resource hash for entry ${index}.`);
          continue;
        }
        sourceResourceHashes.set(resource.uri, resource.sha256.toLowerCase());
      }
    }
    if (await fileSha256(sceneRealPath) !== sceneSourceSha256) {
      throw new Error('Файл из --scene не совпадает с исходной сценой из report.json (SHA-256). Перезапустите анализ для выбранного файла.');
    }
    if (sceneDirectory) {
      let resourceUris = [...sourceResourceHashes.keys()];
      if (!Array.isArray(reportJson.sourceResources)) {
        packageIntegrityProblems.push('This report predates external-resource hashes; run the latest analysis before exporting its ZIP.');
        if (sceneExtension === '.gltf') {
          let legacyDocument: { buffers?: Array<{ uri?: unknown }>; images?: Array<{ uri?: unknown }> };
          try { legacyDocument = JSON.parse(await readFile(sceneRealPath, 'utf8')) as typeof legacyDocument; } catch { throw new Error('Файл --scene.gltf содержит некорректный JSON.'); }
          resourceUris = [...(legacyDocument.buffers ?? []), ...(legacyDocument.images ?? [])]
            .map((resource) => resource.uri)
            .filter((uri): uri is string => typeof uri === 'string' && uri.length > 0 && !/^(?:data|blob):/i.test(uri) && !/^[a-z][a-z\d+.-]*:/i.test(uri) && !uri.startsWith('//') && !uri.startsWith('/'));
        } else {
          packageIntegrityProblems.push('This GLB report has no external-resource inventory; run the latest analysis before serving or packaging external assets.');
        }
      }
      for (const uri of resourceUris) {
        let clean = uri.split(/[?#]/, 1)[0] ?? uri;
        try { clean = decodeURIComponent(clean); } catch { /* Keep malformed percent escapes as literal filename characters. */ }
        clean = clean.replace(/\\/g, '/');
        const candidate = resolve(sceneDirectory, clean);
        if (!inside(sceneDirectory, candidate)) {
          packageIntegrityProblems.push(`External resource escapes the scene folder: ${uri}`);
          continue;
        }
        let actual: string;
        try { actual = await realpath(candidate); } catch {
          packageIntegrityProblems.push(`Referenced external resource is missing: ${uri}`);
          continue;
        }
        if (!inside(sceneDirectory, actual) || !(await stat(actual)).isFile()) {
          packageIntegrityProblems.push(`Referenced external resource is not a local file: ${uri}`);
          continue;
        }
        const archiveName = archiveResourceName(uri);
        const expectedSha256 = sourceResourceHashes.get(uri);
        if (!expectedSha256) {
          packageIntegrityProblems.push(`The analysis report has no SHA-256 for external resource: ${uri}`);
        } else if (await fileSha256(actual) !== expectedSha256) {
          packageIntegrityProblems.push(`External resource changed after analysis: ${uri}`);
          continue;
        }
        allowedSceneAssets.set(candidate, actual);
        const previous = packagedSceneAssets.get(archiveName);
        if (previous && (previous.filePath !== actual || previous.expectedSha256 !== expectedSha256)) {
          throw new Error(`Two external resources resolve to the same ZIP path: ${archiveName}`);
        }
        packagedSceneAssets.set(archiveName, { filePath: actual, uri, ...(expectedSha256 ? { expectedSha256 } : {}) });
      }
      for (const { filePath } of packagedSceneAssets.values()) {
        sceneAndResourcesSize += (await stat(filePath)).size;
      }
    }
  }

  const server = createServer(async (request, response) => {
    const host = String(request.headers.host ?? '').toLowerCase();
    if (host !== `127.0.0.1:${PORT}` && host !== `localhost:${PORT}`) {
      response.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' }).end('Forbidden');
      return;
    }
    let pathname: string;
    try {
      pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://127.0.0.1').pathname);
    } catch {
      response.writeHead(400).end('Bad request');
      return;
    }
    if (pathname === '/__walkcheck/report.zip') {
      if (request.method !== 'GET') {
        response.writeHead(405, { allow: 'GET' }).end('Method not allowed');
        return;
      }
      if (!sceneRealPath || !sceneExtension || !sceneSourceSha256) {
        response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('No verified scene was configured. Start walkcheck serve with --scene.');
        return;
      }
      if (packageIntegrityProblems.length > 0) {
        response.writeHead(409, { 'content-type': 'text/plain; charset=utf-8' }).end(
          `The ZIP cannot be created because the analyzed source set is incomplete or changed. Re-run analysis. ${packageIntegrityProblems.join(' ')}`,
        );
        return;
      }
      try {
        const reportJsonPath = resolve(root, 'report.json');
        const reportJsonRealPath = await realpath(reportJsonPath);
        if (!inside(root, reportJsonRealPath)) {
          response.writeHead(409, { 'content-type': 'text/plain; charset=utf-8' }).end('report.json is outside the report directory. Restart the viewer with a clean report.');
          return;
        }
        const reportJson = await readFile(reportJsonRealPath, 'utf8');
        const report = JSON.parse(reportJson) as Record<string, unknown>;
        if (typeof report.sourceSha256 !== 'string' || report.sourceSha256.toLowerCase() !== sceneSourceSha256) {
          response.writeHead(409, { 'content-type': 'text/plain; charset=utf-8' }).end('The report changed after the source scene was verified. Restart the viewer.');
          return;
        }
        const currentSourceBase = typeof report.source === 'string' ? report.source.split(/[\\/]/).pop() : undefined;
        if (!currentSourceBase || currentSourceBase === '.' || currentSourceBase === '..' || currentSourceBase.includes('\0')
          || currentSourceBase.endsWith('.') || currentSourceBase.endsWith(' ')
          || /[<>:"|?*\u0000-\u001f]/.test(currentSourceBase)
          || extname(currentSourceBase).toLowerCase() !== sceneExtension) {
          response.writeHead(409, { 'content-type': 'text/plain; charset=utf-8' }).end('report.json no longer identifies the scene format being served. Re-run the analysis.');
          return;
        }
        const sourceArchiveName = `scene/${currentSourceBase}`;
        if ([...packagedSceneAssets.keys()].some((name) => `scene/${name}`.toLowerCase() === sourceArchiveName.toLowerCase())) {
          response.writeHead(409, { 'content-type': 'text/plain; charset=utf-8' }).end('A resource path conflicts with the scene file inside the ZIP. Re-run analysis after renaming the resource.');
          return;
        }
        const sourceFiles: ReportPackageSourceFile[] = [{
          archiveName: sourceArchiveName,
          filePath: sceneRealPath,
          expectedSha256: sceneSourceSha256,
        }];
        let packagedBytes = sceneSize;
        for (const [archiveName, resource] of packagedSceneAssets) {
          const resourceInfo = await stat(resource.filePath);
          if (!resourceInfo.isFile()) throw new Error(`ZIP resource is not a file: ${archiveName}`);
          packagedBytes += resourceInfo.size;
          sourceFiles.push({
            archiveName: `scene/${archiveName}`,
            filePath: resource.filePath,
            ...(resource.expectedSha256 ? { expectedSha256: resource.expectedSha256, resourceUri: resource.uri } : {}),
          });
        }
        if (packagedBytes > maxInputBytes) {
          response.writeHead(413, { 'content-type': 'text/plain; charset=utf-8' }).end(`Scene and resources exceed the configured ${maxInputMiB} MiB limit.`);
          return;
        }
        for (const sourceFile of sourceFiles) {
          if (sourceFile.expectedSha256 && await fileSha256(sourceFile.filePath) !== sourceFile.expectedSha256.toLowerCase()) {
            response.writeHead(409, { 'content-type': 'text/plain; charset=utf-8' }).end(
              sourceFile.resourceUri
                ? `The source resource “${sourceFile.resourceUri}” changed after analysis. Re-run analysis before exporting the ZIP.`
                : 'The source scene changed after analysis. Re-run analysis before exporting the ZIP.',
            );
            return;
          }
        }
        const packageNames = new Set(['report.html', 'report.json', 'report.md', ...PORTABLE_REPORT_PACKAGE_FILES.map((file) => file.archiveName.toLowerCase())]);
        for (const sourceFile of sourceFiles) {
          const key = sourceFile.archiveName.toLowerCase();
          if (packageNames.has(key)) {
            response.writeHead(409, { 'content-type': 'text/plain; charset=utf-8' }).end(`ZIP package path conflicts with another file: ${sourceFile.archiveName}`);
            return;
          }
          packageNames.add(key);
        }
        const markdownPath = resolve(root, 'report.md');
        let markdownSource: { path: string } | { text: string };
        try {
          const markdownRealPath = await realpath(markdownPath);
          const markdownInfo = await stat(markdownRealPath);
          markdownSource = inside(root, markdownRealPath) && markdownInfo.isFile()
            ? { path: markdownRealPath }
            : { text: makeMarkdownRepairReport(report) };
        } catch {
          markdownSource = { text: makeMarkdownRepairReport(report) };
        }
        response.writeHead(200, {
          'content-type': 'application/zip',
          'content-disposition': 'attachment; filename="walkcheck-report.zip"',
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
        });
        await writeReportPackageStream(
          reportRealPath,
          reportJsonRealPath,
          markdownSource,
          sourceFiles,
          Writable.toWeb(response) as WritableStream<Uint8Array>,
          PORTABLE_REPORT_PACKAGE_FILES,
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        process.stderr.write(`walkcheck ZIP: ${message}\n`);
        if (!response.headersSent) response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
        if (!response.writableEnded) response.destroy(error instanceof Error ? error : undefined);
      }
      return;
    }
    if (pathname === '/__walkcheck/scene.glb' || pathname === '/__walkcheck/scene.gltf') {
      if (!sceneRealPath || !sceneSourceSha256) {
        response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('No scene was configured. Start walkcheck serve with --scene <file.glb|file.gltf>.');
        return;
      }
      if (pathname !== `/__walkcheck/scene${sceneExtension}`) {
        response.writeHead(404).end('Scene format does not match this endpoint.');
        return;
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { allow: 'GET, HEAD' }).end('Method not allowed');
        return;
      }
      if (sceneAndResourcesSize > MAX_BROWSER_PREVIEW_BYTES) {
        response.writeHead(413, { 'content-type': 'text/plain; charset=utf-8' }).end('The scene and its resources are too large for the interactive browser preview; report and ZIP processing remain available.');
        return;
      }
      const currentSceneInfo = await stat(sceneRealPath);
      if (!currentSceneInfo.isFile() || currentSceneInfo.size === 0 || currentSceneInfo.size > maxInputBytes) {
        response.writeHead(409, { 'content-type': 'text/plain; charset=utf-8' }).end('The source scene changed size or disappeared after analysis. Re-run analysis.');
        return;
      }
      if (await fileSha256(sceneRealPath) !== sceneSourceSha256) {
        response.writeHead(409, { 'content-type': 'text/plain; charset=utf-8' }).end('The source scene changed after analysis. Re-run analysis before previewing it.');
        return;
      }
      response.writeHead(200, {
        'content-type': sceneExtension === '.gltf' ? 'model/gltf+json; charset=utf-8' : 'model/gltf-binary',
        'content-length': currentSceneInfo.size,
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      });
      if (request.method === 'HEAD') {
        response.end();
        return;
      }
      const stream = createReadStream(sceneRealPath);
      stream.on('error', () => response.destroy());
      response.on('close', () => stream.destroy());
      stream.pipe(response);
      return;
    }
    if (pathname.startsWith('/__walkcheck/assets/')) {
      if (!sceneDirectory) {
        response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('No source scene directory was configured.');
        return;
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { allow: 'GET, HEAD' }).end('Method not allowed');
        return;
      }
      const relativeAssetPath = pathname.slice('/__walkcheck/assets/'.length);
      const candidate = resolve(sceneDirectory, relativeAssetPath);
      const allowedAsset = allowedSceneAssets.get(candidate);
      if (!inside(sceneDirectory, candidate) || !allowedAsset) {
        response.writeHead(404).end('Not found');
        return;
      }
      try {
        const actual = await realpath(allowedAsset);
        if (!inside(sceneDirectory, actual)) {
          response.writeHead(403).end('Forbidden');
          return;
        }
        const info = await stat(actual);
        if (!info.isFile()) {
          response.writeHead(404).end('Not found');
          return;
        }
        if (sceneAndResourcesSize > MAX_BROWSER_PREVIEW_BYTES) {
          response.writeHead(413, { 'content-type': 'text/plain; charset=utf-8' }).end('The scene and its resources are too large for the interactive browser preview; report and ZIP processing remain available.');
          return;
        }
        const extension = extname(actual).toLowerCase();
        const contentType = extension === '.bin' ? 'application/octet-stream'
          : extension === '.png' ? 'image/png'
            : extension === '.jpg' || extension === '.jpeg' ? 'image/jpeg'
              : extension === '.webp' ? 'image/webp'
                : extension === '.ktx2' ? 'image/ktx2'
                  : 'application/octet-stream';
        response.writeHead(200, {
          'content-type': contentType,
          'content-length': info.size,
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
        });
        if (request.method === 'HEAD') {
          response.end();
          return;
        }
        const stream = createReadStream(actual);
        stream.on('error', () => response.destroy());
        response.on('close', () => stream.destroy());
        stream.pipe(response);
      } catch {
        response.writeHead(404).end('Not found');
      }
      return;
    }
    if (pathname === '/') pathname = '/report.html';
    const target = resolve(root, `.${pathname}`);
    if (!inside(root, target)) {
      response.writeHead(403).end('Forbidden');
      return;
    }

    try {
      const actual = await realpath(target);
      if (!inside(root, actual)) {
        response.writeHead(403).end('Forbidden');
        return;
      }
      const fileInfo = await stat(actual);
      if (!fileInfo.isFile()) {
        response.writeHead(404).end('Not found');
        return;
      }
      const extension = extname(actual).toLowerCase();
      const contentType = extension === '.html'
        ? 'text/html; charset=utf-8'
        : extension === '.json'
          ? 'application/json; charset=utf-8'
          : 'application/octet-stream';
      response.writeHead(200, {
        'content-type': contentType,
        'content-length': fileInfo.size,
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      });
      const stream = createReadStream(actual);
      stream.on('error', () => response.destroy());
      response.on('close', () => stream.destroy());
      stream.pipe(response);
    } catch {
      response.writeHead(404).end('Not found');
    }
  });

  await new Promise<void>((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(PORT, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolvePromise();
    });
  });

  const url = `http://localhost:${PORT}/report.html${sceneRealPath && sceneAndResourcesSize <= MAX_BROWSER_PREVIEW_BYTES ? '?scene=served' : ''}`;
  process.stdout.write(`Gatekeeper report: ${url}\nPress Ctrl+C to stop the local server.\n`);
  if (options.openBrowser !== false) openBrowser(url);
}
