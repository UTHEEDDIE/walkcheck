import { createHash } from 'node:crypto';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { generateReportHtml } from '../src/report-html.js';
import { createReportPackage } from '../src/report-package.js';
import type { AnalysisReport, Finding } from '../src/types.js';
import { canonicalFinding, findingCopy } from '../src/report-copy.js';

function makeReport(sourceSha256: string): AnalysisReport {
  return {
    version: '0.1.0',
    verdict: 'WARN',
    source: 'sample.glb',
    sourceSha256,
    profile: 'smogport-slot-50x50',
    profileName: 'Smogport city slot',
    profileSha256: 'profile-hash',
    assetType: 'generic',
    checksPerformed: ['L0', 'L1', 'L2', 'L3', 'L4'],
    profileBounds: { maxX: 50, maxY: 30, maxZ: 50, maxPivotOffsetMeters: 0.25, maxGroundOffsetMeters: 0.25, minLargestDimensionMeters: 0.05 },
    profileBudgets: { maxTriangles: 150000, maxDrawCalls: 80, maxVramMB: 48, maxTextureSize: 2048 },
    metrics: {
      triangles: 10,
      drawCalls: 1,
      uniqueMaterials: 0,
      uniqueTextures: 0,
      maxTextureSize: 0,
      textureVramMB: 0,
      geometryVramMB: 0,
      estimatedVramMB: 0,
      floorHoleCount: 0,
      walkableAreaPercent: 100,
      navmeshPolygons: 1,
      stackedVoxelColumns: 0,
      maxLayersPerColumn: 1,
      boundsMeters: { min: [0, 0, 0], max: [1, 0, 1], size: [1, 0, 1] },
      activeNodes: 1,
    },
    findings: [],
    agentResults: [],
    walkableMesh: { positions: [0, 0, 0, 0, 0, 1, 1, 0, 0], indices: [0, 1, 2] },
  };
}

describe('Walkcheck Stage 3', () => {
  it('keeps English canonical finding data while allowing Russian UI copy', () => {
    const source: Finding = {
      ruleId: 'L4_REQUIRED_NODES_MISSING',
      layer: 'L4',
      severity: 'WARN',
      measured: 0,
      limit: 1,
      position: [1, 0, 2],
      message: 'В сцене найдено 0 нод с префиксом ZONE_; профиль ожидает не менее 1.',
      hint: 'Добавьте не менее 1 игровых нод с именами, начинающимися на ZONE_.',
    };
    const canonical = canonicalFinding(source);
    expect(canonical.message).toContain('ZONE_');
    expect(canonical.message).not.toMatch(/[А-Яа-я]/);
    expect(canonical.measured).toBe(0);
    expect(canonical.limit).toBe(1);
    expect(findingCopy(canonical, 'ru').message).toContain('ZONE_');
  });

  it('keeps validator diagnostics and connector IDs when canonicalizing findings', () => {
    const validatorFinding: Finding = {
      ruleId: 'GLTF_NODE_EMPTY',
      layer: 'L0',
      severity: 'INFO',
      measured: 'NODE_EMPTY',
      limit: 'valid glTF 2.0 structure',
      message: 'Empty node encountered.',
      hint: 'Open /nodes/1 in the glTF JSON and review this validator finding.',
    };
    expect(canonicalFinding(validatorFinding)).toEqual(validatorFinding);

    const connectorFinding: Finding = {
      ruleId: 'L2_CONNECTOR_POSITION',
      layer: 'L2',
      severity: 'ERROR',
      measured: 0.4,
      limit: 0.05,
      message: 'Точка стыка west расположена не в ожидаемой координате в метрах.',
      hint: 'Переместите CONNECTOR_WEST к [0, 0, 0] или измените координату и допуск профиля.',
    };
    const canonical = canonicalFinding(connectorFinding);
    expect(findingCopy(canonical, 'en').message).toContain('west');
    expect(findingCopy(canonical, 'ru').message).toContain('west');

    const wallFinding: Finding = {
      ruleId: 'L3_SINGLE_SIDED_WALLS',
      layer: 'L3',
      severity: 'WARN',
      measured: '1 node(s); 2.5 / 10 m² sampled open',
      limit: '< 10% reverse-side rays entering open space for each node',
      message: 'Found 1 large vertical single-sided mesh node(s) with open space behind their reverse faces.',
      hint: 'Affected nodes (up to 5): WALL at [1, 2, 3]. Reverse rays were checked against the complete mesh node.',
    };
    const once = canonicalFinding(wallFinding);
    const twice = canonicalFinding(once);
    expect(once.hint).toContain('WALL at [1, 2, 3]');
    expect(twice.hint).toContain('WALL at [1, 2, 3]');
  });

  it('writes a self-contained viewer and embeds a matching small GLB', async () => {
    const scene = Buffer.from('synthetic-glb-payload');
    const hash = createHash('sha256').update(scene).digest('hex');
    const html = await generateReportHtml(makeReport(hash), scene);

    expect(html).toContain('window.walkcheckScene="c3ludGhldGljLWdsYi1wYXlsb2Fk"');
    expect(html).toContain('Export X-Ray Card (PNG)');
    expect(html).toContain('Record 5s Orbit/Probe (WebM)');
    expect(html).toContain('data-copy="verifiedBy"');
    expect(html).toContain('data-copy="profileLabel"');
    expect(html).toContain('data-copy="noUpload"');
    expect(html).toContain('id="download-report" type="button" data-copy="downloadReport"');
    expect(html).toContain('id="fit-slot" type="button" data-copy="fitSlot"');
    expect(html).toContain('id="fit-scene" class="fit-scene"');
    expect(html).toContain('id="scene-detail" class="detail-select"');
    expect(html).toContain('<option value="geometry" data-copy="detailGeometry">Geometry only</option>');
    expect(html).toContain('<option value="baseColor" data-copy="detailBaseColor">Base color</option>');
    expect(html).toContain('<option value="full" data-copy="detailFullMaterials">Full materials</option>');
    expect(html).toContain('id="scene-progress" max="100" value="0" hidden');
    expect(html).toContain('class="brand-logo"');
    expect(html).toContain('data:image/svg+xml;base64,');
    expect(html).toContain('.ts-wrapper');
    expect(html).toContain('.ts-dropdown');
    expect(html).toContain('.ts-wrapper.single .ts-control:after');
    expect(html).not.toContain('language-control::after');
    expect(html).toContain('appearance:none');
    expect(html).not.toContain('::picker(select)');
    expect(html).toContain('text-align:center;text-align-last:center');
    expect(html).not.toContain('.language-select,.detail-select,.language-select option,.detail-select option{text-align:left}');
    expect(html).toContain('id="walkcheck-report-data"');
    expect(html).toContain('sceneParts:');
    expect(html).toContain('/__walkcheck/report.zip');
    expect(html).toContain('walkcheck-report.zip');
    expect(html).toContain('preparingReportPackage');
    expect(html).toContain('scrollbar-gutter:stable');
    expect(html).toContain('#findings{min-height:132px}');
    expect(html).toContain('#details:has(h3){flex:0 1 24vh;min-height:112px;max-height:24vh}');
    expect(html).toContain('#details:not(:has(h3)){flex:0 0 auto;min-height:54px;max-height:80px}');
    expect(html).toContain('grid-template-columns:repeat(3,minmax(0,1fr))');
    expect(html).toMatch(/<div class="summary-heading"><h1 id="source-name">[\s\S]*?<\/h1><span class="verdict [^"]+" id="verdict">[^<]+<\/span><\/div>/);
    expect(html).toMatch(/<select id="language-select"[^>]*>/);
    expect(html).toMatch(/\.language-select\{[^}]*appearance:none/i);
    expect(html).not.toMatch(/\.language-select\{[^}]*appearance:auto/i);
    expect(html).toContain('html,body{width:100%;height:100%;overflow:hidden}');
    expect(html).toContain('<option value="zh-CN">简体中文</option>');
    expect(html).toContain('<option value="es-419">Español (Latinoamérica)</option>');
    const languageSelect = html.match(/<select id="language-select"[^>]*>([\s\S]*?)<\/select>/)?.[1] ?? '';
    expect(languageSelect.match(/<option value=/g)).toHaveLength(13);
    expect(html).not.toMatch(/<(?:script|link)[^>]+(?:src|href)="https?:\/\//i);
  }, 30_000);

  it('creates a self-contained ZIP with HTML, JSON, and an AI-readable Markdown repair report', () => {
    const html = '<!doctype html><script id="walkcheck-report-data">window.walkcheckReport=null;window.walkcheckScene=null;window.walkcheckEmbeddedScene=null;</script>';
    const sceneBytes = Buffer.from('scene-glb-bytes');
    const hash = createHash('sha256').update(sceneBytes).digest('hex');
    const reportJson = JSON.stringify({
      verdict: 'REJECT', source: 'scene.glb', sourceSha256: hash, profile: 'test-profile', profileName: 'Test profile',
      assetType: 'building', checksPerformed: ['L0', 'L1'], metrics: { triangles: 12, drawCalls: 3, estimatedVramMB: 4.5 },
      profileBudgets: { maxTriangles: 10, maxDrawCalls: 5, maxVramMB: 4, maxTextureSize: 1024 },
      findings: [{ ruleId: 'L1_TRIANGLE_BUDGET', layer: 'L1', severity: 'ERROR', message: 'Too many triangles.', hint: 'Reduce the triangle count.', measured: 12, limit: 10, position: [1, 2, 3] }],
    });
    const archive = createReportPackage(html, reportJson, {
      format: 'glb', data: sceneBytes.toString('base64'), resources: {}, resourceData: [], sourceSha256: hash,
    });
    const files = unzipSync(archive);

    expect(Object.keys(files).sort()).toEqual(['report.html', 'report.json', 'report.md']);
    const packagedHtml = strFromU8(files['report.html']!);
    expect(packagedHtml).toContain(`window.walkcheckEmbeddedScene={"format":"glb","data":"${sceneBytes.toString('base64')}"`);
    expect(JSON.parse(strFromU8(files['report.json']!))).toEqual(JSON.parse(reportJson));
    const markdown = strFromU8(files['report.md']!);
    expect(markdown).toContain('# Walkcheck repair report');
    expect(markdown).toContain('[ERROR] `L1_TRIANGLE_BUDGET`');
    expect(markdown).toContain('Suggested fix');
    expect(markdown).toContain('Reduce the triangle count.');
    expect(() => createReportPackage('', reportJson)).toThrow('HTML report is empty.');
    expect(() => createReportPackage(null as unknown as string, reportJson)).toThrow('HTML report is empty.');
    const scene = { format: 'glb' as const, data: sceneBytes.toString('base64'), resources: {}, resourceData: [], sourceSha256: hash };
    expect(() => createReportPackage(html, 'not-json', scene)).toThrow('Report JSON is invalid.');
    expect(() => createReportPackage(html, 'null', scene)).toThrow('Report JSON must contain an object.');
    expect(() => createReportPackage(html, JSON.stringify({ sourceSha256: 'other' }), scene)).toThrow('loaded scene does not match');
    expect(() => createReportPackage(html, JSON.stringify({ sourceSha256: hash, findings: {} }), scene)).toThrow('findings must be an array');
    expect(() => createReportPackage(html.replace('id="walkcheck-report-data"', 'id="missing"'), reportJson, scene)).toThrow('insertion point');
  });

  it('does not embed a scene that differs from the hashed input', async () => {
    const scene = Buffer.from('different-payload');
    const html = await generateReportHtml(makeReport('not-the-scene-hash'), scene);
    expect(html).toContain('window.walkcheckScene=null');
    expect(html).toContain('Scene data is not embedded.');
    expect(html).toContain('id="choose-scene" type="button" data-copy="loadScene"');
  }, 30_000);

  it('keeps a glTF scene and its external data-URI resources inside the standalone HTML', () => {
    const html = '<script id="walkcheck-report-data">window.walkcheckReport=null;window.walkcheckScene=null;window.walkcheckEmbeddedScene=null;</script>';
    const gltf = JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'mesh.bin', byteLength: 3 }] });
    const hash = createHash('sha256').update(gltf).digest('hex');
    const reportJson = JSON.stringify({
      verdict: 'PASS', source: 'scene.gltf', sourceSha256: hash, profile: 'test-profile', profileName: 'Test profile',
      checksPerformed: ['L0'], profileBudgets: { maxTriangles: 10, maxDrawCalls: 5, maxVramMB: 4, maxTextureSize: 1024 }, findings: [],
    });
    const archive = createReportPackage(html, reportJson, {
      format: 'gltf', data: gltf, resources: { 'mesh.bin': 0 }, resourceData: ['data:application/octet-stream;base64,AQID'], sourceSha256: hash,
    });
    const files = unzipSync(archive);
    const packagedHtml = strFromU8(files['report.html']!);
    const marker = 'window.walkcheckEmbeddedScene=';
    const start = packagedHtml.indexOf(marker) + marker.length;
    const end = packagedHtml.indexOf(';</script>', start);
    const embedded = JSON.parse(packagedHtml.slice(start, end)) as { format: string; data: string; resources: Record<string, number>; resourceData: string[] };

    expect(embedded.format).toBe('gltf');
    expect(JSON.parse(embedded.data)).toEqual(JSON.parse(gltf));
    expect(embedded.resourceData[embedded.resources['mesh.bin']!]).toBe('data:application/octet-stream;base64,AQID');
    expect(() => createReportPackage(html, reportJson, {
      format: 'gltf', data: gltf, resources: { 'mesh.bin': 0 }, resourceData: ['blob:temporary-only'], sourceSha256: hash,
    })).toThrow('not embedded as a data URI');
  });

  it('does not label a zero byte GLB as embedded data', async () => {
    const scene = Buffer.alloc(0);
    const hash = createHash('sha256').update(scene).digest('hex');
    const html = await generateReportHtml(makeReport(hash), scene);

    expect(html).toContain('window.walkcheckScene=null');
    expect(html).toContain('Scene data is not embedded.');
  });

  it('adds an agent selector when the report contains multiple navmeshes', async () => {
    const report = makeReport('not-a-scene-hash');
    report.agentResults = [
      { id: 'pedestrian', name: 'Pedestrian', type: 'pedestrian', metrics: { walkableAreaPercent: 80, navmeshPolygons: 12 }, walkableMesh: { positions: [], indices: [] } },
      { id: 'vehicle', name: 'Vehicle', type: 'vehicle', metrics: { walkableAreaPercent: 65, navmeshPolygons: 8 }, walkableMesh: { positions: [], indices: [] } },
    ];
    const html = await generateReportHtml(report);

    expect(html).toContain('<select id="agent-select">');
    expect(html).toContain('<option value="pedestrian">Pedestrian</option>');
    expect(html).toContain('<option value="vehicle">Vehicle</option>');
  }, 30_000);

  it('embeds an older report without agentResults for the backward-compatible viewer', async () => {
    const report = makeReport('not-a-scene-hash');
    delete (report as Partial<AnalysisReport>).agentResults;
    const html = await generateReportHtml(report);

    expect(html).toContain(`window.walkcheckReport=${JSON.stringify(report)}`);
    expect(html).not.toContain('"agentResults":');
    expect(html).toContain('walkcheckReport');
  }, 30_000);
});
