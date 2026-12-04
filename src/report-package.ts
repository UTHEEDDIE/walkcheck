import { strToU8, zipSync } from 'fflate';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { Readable, Transform } from 'node:stream';
import { ZipWriter } from '@zip.js/zip.js';

export interface EmbeddedScenePackage {
  format: 'glb' | 'gltf';
  /** Base64 for GLB, UTF-8 glTF JSON text for GLTF. */
  data: string;
  /** Resource URL or path to an index in resourceData for external glTF resources. */
  resources: Record<string, number>;
  /** Unique external glTF resources as data URIs, stored only once each. */
  resourceData: string[];
  sourceSha256: string;
}

function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function markdownText(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/[\\`*_{}\[\]()#+!|]/g, '\\$&').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function markdownCode(value: unknown): string {
  // Backslashes do not escape delimiters inside a code span, and line breaks
  // can end the span entirely. Replace both before wrapping the value.
  return `\`${String(value ?? '—').replace(/\r?\n/g, ' ').replaceAll('`', '\u02cb')}\``;
}

function markdownBlockquote(value: unknown): string {
  const text = typeof value === 'string' ? value : String(value ?? '—');
  return text.split(/\r?\n/).map((line) => line ? `> ${markdownText(line)}` : '>').join('\n');
}

export function makeMarkdownRepairReport(report: Record<string, unknown>): string {
  const metrics = report.metrics && typeof report.metrics === 'object' && !Array.isArray(report.metrics)
    ? report.metrics as Record<string, unknown>
    : {};
  const budgets = report.profileBudgets && typeof report.profileBudgets === 'object' && !Array.isArray(report.profileBudgets)
    ? report.profileBudgets as Record<string, unknown>
    : {};
  const bounds = report.profileBounds && typeof report.profileBounds === 'object' && !Array.isArray(report.profileBounds)
    ? report.profileBounds as Record<string, unknown>
    : {};
  const boundsSize = metrics.boundsMeters && typeof metrics.boundsMeters === 'object' && !Array.isArray(metrics.boundsMeters)
    ? (metrics.boundsMeters as Record<string, unknown>).size
    : undefined;
  const findings = report.findings;
  if (findings !== undefined && !Array.isArray(findings)) {
    throw new Error('Report findings must be an array.');
  }
  const rows = (findings ?? []).map((item, index) => {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Report finding at index ${index} is malformed.`);
    }
    const finding = item as Record<string, unknown>;
    for (const field of ['ruleId', 'layer', 'severity', 'message', 'hint']) {
      if (typeof finding[field] !== 'string') {
        throw new Error(`Report finding at index ${index} is missing a valid ${field}.`);
      }
    }
    return { finding, index };
  });
  const severityOrder: Record<string, number> = { ERROR: 0, WARN: 1, INFO: 2 };
  rows.sort((a, b) => (severityOrder[String(a.finding.severity)] ?? 3) - (severityOrder[String(b.finding.severity)] ?? 3) || a.index - b.index);
  const scalar = (value: unknown): string => value === null || value === undefined ? '—' : String(value);
  const output = [
    '# Walkcheck repair report',
    '',
    `- Verdict: ${scalar(report.verdict)}`,
    `- Source: ${markdownCode(scalar(report.source))}`,
    `- Source SHA-256: ${markdownCode(scalar(report.sourceSha256))}`,
    `- Analysis input limit (MiB): ${scalar(report.inputLimitMiB)}`,
    `- Asset type: ${markdownCode(scalar(report.assetType))}`,
    `- Policy profile: ${markdownText(scalar(report.profileName))} (${markdownCode(scalar(report.profile))})`,
    `- Checks performed: ${markdownCode(Array.isArray(report.checksPerformed) ? report.checksPerformed.join(', ') : '—')}`,
    '',
    '## Metrics',
    '',
    `- Triangles: ${scalar(metrics.triangles)}`,
    `- Draw calls: ${scalar(metrics.drawCalls)}`,
    `- Estimated VRAM (MiB): ${scalar(metrics.estimatedVramMB)}`,
    `- Walkable area (%): ${scalar(metrics.walkableAreaPercent)}`,
    `- Floor openings: ${scalar(metrics.floorHoleCount)}`,
    `- Navigation mesh polygons: ${scalar(metrics.navmeshPolygons)}`,
    `- Largest texture (px): ${scalar(metrics.maxTextureSize)}`,
    `- Scene bounds size (m): ${Array.isArray(boundsSize) ? markdownCode(JSON.stringify(boundsSize)) : '—'}`,
    '',
    '## Profile limits',
    '',
    `- Triangle budget: ${markdownCode(scalar(budgets.maxTriangles))}`,
    `- Draw-call budget: ${markdownCode(scalar(budgets.maxDrawCalls))}`,
    `- VRAM budget (MiB): ${markdownCode(scalar(budgets.maxVramMB))}`,
    `- Maximum texture size (px): ${markdownCode(scalar(budgets.maxTextureSize))}`,
    `- Maximum dimensions (m): ${markdownCode(JSON.stringify([bounds.maxX ?? null, bounds.maxY ?? null, bounds.maxZ ?? null]))}`,
    '',
  ];
  if (Array.isArray(report.sourceResources) && report.sourceResources.length > 0) {
    output.push('## External source resources', '');
    for (const [index, value] of report.sourceResources.entries()) {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error(`Report source resource at index ${index} is malformed.`);
      }
      const resource = value as Record<string, unknown>;
      if (typeof resource.uri !== 'string' || typeof resource.sha256 !== 'string' || !/^[a-f\d]{64}$/i.test(resource.sha256)) {
        throw new Error(`Report source resource at index ${index} is missing a valid URI or SHA-256.`);
      }
      output.push(`- ${markdownCode(resource.uri)} · ${markdownCode(resource.sha256)} · ${scalar(resource.size)} bytes`);
    }
    output.push('');
  }
  if (Array.isArray(report.agentResults) && report.agentResults.length > 0) {
    output.push('## Navigation agents', '');
    for (const [index, value] of report.agentResults.entries()) {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error(`Report agent result at index ${index} is malformed.`);
      }
      const agent = value as Record<string, unknown>;
      const agentMetrics = agent.metrics && typeof agent.metrics === 'object' && !Array.isArray(agent.metrics)
        ? agent.metrics as Record<string, unknown>
        : {};
      output.push(
        `### ${markdownText(scalar(agent.name))} (${markdownCode(scalar(agent.id))})`,
        '',
        `- Type: ${markdownCode(scalar(agent.type))}`,
        `- Walkable area (%): ${scalar(agentMetrics.walkableAreaPercent)}`,
        `- Navigation mesh polygons: ${scalar(agentMetrics.navmeshPolygons)}`,
        `- Input triangles: ${scalar(agentMetrics.navInputTriangles)}`,
        '',
      );
    }
    output.push('');
  }
  output.push(
    `## Findings (${rows.length})`,
    '',
  );
  if (rows.length === 0) output.push('No findings were reported.', '');
  for (const { finding, index } of rows) {
    output.push(
      `### [${markdownText(String(finding.severity))}] ${markdownCode(finding.ruleId)}`,
      '',
      `- Layer: ${markdownCode(finding.layer)}`,
      `- Agent: ${markdownCode(scalar(finding.agentId))}`,
      `- Measured: ${markdownCode(scalar(finding.measured))}`,
      `- Limit: ${markdownCode(scalar(finding.limit))}`,
    );
    if (Array.isArray(finding.position)) output.push(`- Position (meters): ${markdownCode(JSON.stringify(finding.position))}`);
    if (finding.targets && typeof finding.targets === 'object' && !Array.isArray(finding.targets)) {
      output.push(`- Targets: ${markdownCode(JSON.stringify(finding.targets))}`);
    }
    output.push('- Finding:', markdownBlockquote(finding.message), '- Suggested fix:', markdownBlockquote(finding.hint), `- Original finding index: ${index}`, '');
  }
  return `${output.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}

export interface ReportPackageSourceFile {
  archiveName: string;
  filePath: string;
  /** Set for the main scene so a file changed after analysis cannot silently enter the archive. */
  expectedSha256?: string;
  resourceUri?: string;
}

export interface ReportPackageTextFile {
  archiveName: string;
  contents: string;
}

function sourceReadable(file: ReportPackageSourceFile): ReadableStream<Uint8Array> {
  const nodeStream = createReadStream(file.filePath, { highWaterMark: 256 * 1024 });
  if (file.expectedSha256) {
    const hash = createHash('sha256');
    const verify = new Transform({
      transform(chunk: Buffer, _encoding, callback) {
        hash.update(chunk);
        callback(null, chunk);
      },
      flush(callback) {
        if (hash.digest('hex') !== file.expectedSha256!.toLowerCase()) {
          callback(new Error(file.resourceUri
            ? `The source resource “${file.resourceUri}” changed after analysis; the report ZIP was stopped.`
            : 'The source scene changed after analysis; the report ZIP was stopped.'));
          return;
        }
        callback();
      },
    });
    return Readable.toWeb(nodeStream.pipe(verify)) as ReadableStream<Uint8Array>;
  }
  return Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
}

/** Streams source files and reports into a ZIP64 archive without buffering the archive in memory. */
export async function writeReportPackageStream(
  reportHtmlPath: string,
  reportJsonPath: string,
  reportMarkdown: { path: string } | { text: string },
  sourceFiles: ReportPackageSourceFile[],
  destination: WritableStream<Uint8Array>,
  additionalFiles: ReportPackageTextFile[] = [],
): Promise<void> {
  const names = new Set(['report.html', 'report.json', 'report.md']);
  for (const archiveName of [...sourceFiles.map((item) => item.archiveName), ...additionalFiles.map((item) => item.archiveName)]) {
    const parts = archiveName.split('/');
    const unsafePart = parts.some((part) => !part
      || part === '..' || part === '.'
      || part.endsWith('.') || part.endsWith(' ')
      || /[<>:"|?*\u0000-\u001f]/.test(part));
    if (!archiveName || archiveName.startsWith('/') || archiveName.includes('\\') || archiveName.includes('\0') || /^[a-z]:/i.test(archiveName) || unsafePart) {
      throw new Error(`Unsafe path in ZIP package: ${archiveName}`);
    }
    if (names.has(archiveName.toLowerCase())) throw new Error(`ZIP package path conflicts with another package file: ${archiveName}`);
    names.add(archiveName.toLowerCase());
  }
  const writer = new ZipWriter(destination, { zip64: true, level: 0, keepOrder: true, bufferedWrite: false });
  try {
    await writer.add('report.html', Readable.toWeb(createReadStream(reportHtmlPath)) as ReadableStream<Uint8Array>, { level: 0, zip64: true });
    await writer.add('report.json', Readable.toWeb(createReadStream(reportJsonPath)) as ReadableStream<Uint8Array>, { level: 0, zip64: true });
    const markdownStream = 'path' in reportMarkdown
      ? createReadStream(reportMarkdown.path)
      : Readable.from([Buffer.from(reportMarkdown.text, 'utf8')]);
    await writer.add('report.md', Readable.toWeb(markdownStream) as ReadableStream<Uint8Array>, { level: 0, zip64: true });
    for (const additionalFile of additionalFiles) {
      await writer.add(additionalFile.archiveName, Readable.toWeb(Readable.from([Buffer.from(additionalFile.contents, 'utf8')])) as ReadableStream<Uint8Array>, { level: 0, zip64: true });
    }
    for (const sourceFile of sourceFiles) {
      await writer.add(sourceFile.archiveName, sourceReadable(sourceFile), { level: 0, zip64: true });
    }
    await writer.close(undefined, { zip64: true });
  } catch (error) {
    try { await writer.close(undefined, { zip64: true }); } catch { /* Preserve the original archive failure. */ }
    throw error;
  }
}

function validateScenePackage(value: EmbeddedScenePackage, report: Record<string, unknown>): void {
  if (!value || typeof value !== 'object') throw new Error('The source scene is not available for the ZIP package.');
  if (value.format !== 'glb' && value.format !== 'gltf') throw new Error('The packaged scene format must be glb or gltf.');
  if (typeof value.data !== 'string' || value.data.length === 0) throw new Error('The source scene is empty.');
  if (typeof value.sourceSha256 !== 'string' || !/^[a-f\d]{64}$/i.test(value.sourceSha256)) throw new Error('The source scene SHA-256 is invalid.');
  if (typeof report.sourceSha256 !== 'string' || value.sourceSha256.toLowerCase() !== report.sourceSha256.toLowerCase()) {
    throw new Error('The loaded scene does not match the report SHA-256. Run the analysis again for this scene.');
  }
  if (!value.resources || typeof value.resources !== 'object' || Array.isArray(value.resources)) throw new Error('The glTF resource map is invalid.');
  if (!Array.isArray(value.resourceData)) throw new Error('The glTF resource data is invalid.');
  for (const [name, index] of Object.entries(value.resources)) {
    if (!name || !Number.isInteger(index) || index < 0 || index >= value.resourceData.length) {
      throw new Error(`Scene resource “${name}” is missing or has an invalid resource index.`);
    }
  }
  for (const [index, uri] of value.resourceData.entries()) {
    if (typeof uri !== 'string' || !/^data:[^,]*;base64,/i.test(uri)) {
      throw new Error(`Scene resource ${index} is missing or is not embedded as a data URI.`);
    }
  }
  if (value.format === 'glb') {
    if (Object.keys(value.resources).length > 0 || value.resourceData.length > 0) {
      throw new Error('A GLB package cannot carry external glTF resources; use a glTF package or the streaming scene ZIP.');
    }
    if (!/^(?:[A-Za-z\d+/]{4})*(?:[A-Za-z\d+/]{2}==|[A-Za-z\d+/]{3}=)?$/.test(value.data)) {
      throw new Error('The packaged GLB data is not valid base64.');
    }
  }
  let sceneBytes: Buffer;
  if (value.format === 'gltf') {
    let parsed: unknown;
    try { parsed = JSON.parse(value.data); } catch { throw new Error('The packaged glTF scene JSON is malformed.'); }
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('The packaged glTF scene must contain a JSON object.');
    sceneBytes = Buffer.from(value.data, 'utf8');
  } else {
    sceneBytes = Buffer.from(value.data, 'base64');
  }
  if (createHash('sha256').update(sceneBytes).digest('hex') !== value.sourceSha256.toLowerCase()) {
    throw new Error('The packaged scene data does not match its declared SHA-256.');
  }
}

export function createReportPackage(html: string, reportJson: string, scene: EmbeddedScenePackage): Uint8Array<ArrayBuffer> {
  if (typeof html !== 'string' || html.trim().length === 0) {
    throw new Error('HTML report is empty.');
  }

  let parsedReport: unknown;
  try {
    parsedReport = JSON.parse(reportJson);
  } catch {
    throw new Error('Report JSON is invalid.');
  }
  if (parsedReport === null || typeof parsedReport !== 'object' || Array.isArray(parsedReport)) {
    throw new Error('Report JSON must contain an object.');
  }
  const report = parsedReport as Record<string, unknown>;
  validateScenePackage(scene, report);
  if (!Array.isArray(report.findings)) throw new Error('Report findings must be an array.');
  if (typeof report.verdict !== 'string' || !['PASS', 'WARN', 'REJECT'].includes(report.verdict)) {
    throw new Error('Report verdict must be PASS, WARN, or REJECT.');
  }
  if (typeof report.source !== 'string' || typeof report.profile !== 'string' || typeof report.profileName !== 'string') {
    throw new Error('Report is missing source or profile fields required by the viewer.');
  }
  if (!Array.isArray(report.checksPerformed)) throw new Error('Report checksPerformed must be an array.');
  if (!report.profileBudgets || typeof report.profileBudgets !== 'object' || Array.isArray(report.profileBudgets)) {
    throw new Error('Report profileBudgets must be an object.');
  }
  if (report.agentResults !== undefined && !Array.isArray(report.agentResults)) {
    throw new Error('Report agentResults must be an array when present.');
  }
  if (report.metrics !== undefined && report.metrics !== null && (typeof report.metrics !== 'object' || Array.isArray(report.metrics))) {
    throw new Error('Report metrics must be an object or null.');
  }
  const scriptMarker = '<script id="walkcheck-report-data">window.walkcheckReport=';
  const scriptMarkerIndex = html.indexOf(scriptMarker);
  if (scriptMarkerIndex < 0) throw new Error('HTML report is missing its scene-data insertion point.');
  const scriptStart = scriptMarkerIndex + '<script id="walkcheck-report-data">'.length;
  const scriptEnd = html.indexOf('</script>', scriptStart);
  if (scriptEnd < 0) throw new Error('HTML report has an incomplete scene-data script.');
  const embeddedScene = { format: scene.format, data: scene.data, resources: scene.resources, resourceData: scene.resourceData, sourceSha256: scene.sourceSha256.toLowerCase() };
  const script = `window.walkcheckReport=${safeJson(report)};window.walkcheckScene=null;window.walkcheckEmbeddedScene=${safeJson(embeddedScene)};`;
  const standaloneHtml = `${html.slice(0, scriptStart)}${script}${html.slice(scriptEnd)}`;
  const markdown = makeMarkdownRepairReport(report);

  // Source scenes are already compressed (GLB/images), so STORE avoids spending time and memory recompressing base64 data.
  return zipSync({
    'report.html': strToU8(standaloneHtml),
    'report.json': strToU8(`${JSON.stringify(report, null, 2)}\n`),
    'report.md': strToU8(markdown),
  }, { level: 0 });
}
