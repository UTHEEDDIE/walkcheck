import { Accessor, Document, NodeIO } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';
import { applySafeFixes } from '../src/safe-fix.js';
import { reportToSarif } from '../src/sarif.js';
import { renderWalkableSvg } from '../src/svg-map.js';
import type { AnalysisReport } from '../src/types.js';

function fakeReport(): AnalysisReport {
  return {
    version: '0.1.0',
    verdict: 'REJECT',
    source: 'fake.glb',
    sourceSha256: null,
    profile: 'test',
    profileName: 'Test',
    profileSha256: 'x',
    assetType: 'generic',
    checksPerformed: ['L0'],
    profileBounds: { maxX: 50, maxY: 30, maxZ: 50, maxPivotOffsetMeters: 0.25, maxGroundOffsetMeters: 0.25, minLargestDimensionMeters: 0 },
    profileBudgets: { maxTriangles: 1, maxDrawCalls: 1, maxVramMB: 1, maxTextureSize: 1 },
    metrics: null,
    findings: [{ ruleId: 'L3_FLOOR_HOLE', layer: 'L3', severity: 'ERROR', measured: 1, limit: 0, position: [1, 2, 3], message: 'hole', hint: 'fix' }],
    agentResults: [{ id: 'a', name: 'Agent', type: 'pedestrian', metrics: {}, walkableMesh: { positions: [0, 0, 0, 4, 0, 0, 0, 0, 4], indices: [0, 1, 2] } }],
  };
}

describe('CLI support tools', () => {
  it('produces SARIF 2.1.0 with remediation and targets', () => {
    const sarif = reportToSarif(fakeReport()) as { version: string; runs: Array<{ results: Array<{ ruleId: string; properties: { remediation: unknown } }> }> };
    expect(sarif.version).toBe('2.1.0');
    expect(sarif.runs[0]?.results[0]?.ruleId).toBe('L3_FLOOR_HOLE');
    expect(sarif.runs[0]?.results[0]?.properties.remediation).toBe(null);
  });

  it('renders a top-down SVG from walkable mesh data', () => {
    const svg = renderWalkableSvg(fakeReport());
    expect(svg).toContain('<svg');
    expect(svg).toContain('<polygon');
    expect(svg).toContain('L3_FLOOR_HOLE');
  });

  it('applies a safe ground fix to a copy in memory', async () => {
    const document = new Document();
    const buffer = document.createBuffer('buffer');
    const positions = document.createAccessor('positions', buffer)
      .setType(Accessor.Type.VEC3)
      .setArray(new Float32Array([0, 2, 0, 1, 2, 0, 0, 2, 1]));
    const indices = document.createAccessor('indices', buffer)
      .setType(Accessor.Type.SCALAR)
      .setArray(new Uint16Array([0, 1, 2]));
    const primitive = document.createPrimitive().setAttribute('POSITION', positions).setIndices(indices);
    const mesh = document.createMesh('mesh').addPrimitive(primitive);
    const scene = document.createScene('scene').addChild(document.createNode('node').setMesh(mesh));
    document.getRoot().setDefaultScene(scene);

    const actions = await applySafeFixes(document);
    expect(actions.some((action) => action.startsWith('ground-align'))).toBe(true);
    expect(scene.listChildren()[0]?.getTranslation()[1]).toBeCloseTo(-2, 5);
  });
});
