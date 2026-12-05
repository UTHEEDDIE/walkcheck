import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Accessor, Document, NodeIO } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';
import { analyzeSceneBytes } from '../src/analysis.js';
import { applyConfigToProfile, applyConfigToReport, loadProjectConfig } from '../src/config.js';
import { loadProfile } from '../src/profile.js';

async function triangleScene(): Promise<Uint8Array> {
  const document = new Document();
  const buffer = document.createBuffer('buffer');
  const positions = document.createAccessor('positions', buffer)
    .setType(Accessor.Type.VEC3)
    .setArray(new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1]));
  const indices = document.createAccessor('indices', buffer)
    .setType(Accessor.Type.SCALAR)
    .setArray(new Uint16Array([0, 1, 2]));
  const primitive = document.createPrimitive().setAttribute('POSITION', positions).setIndices(indices);
  const mesh = document.createMesh('mesh').addPrimitive(primitive);
  const scene = document.createScene('scene').addChild(document.createNode('triangle').setMesh(mesh));
  document.getRoot().setDefaultScene(scene);
  return new NodeIO().writeBinary(document);
}

describe('project config overrides', () => {
  it('overrides budgets, layers, severity and waivers without changing the built-in profile', async () => {
    const loaded = await loadProfile('prop-asset');
    loaded.profile.checks.pivot = false;
    applyConfigToProfile(loaded.profile, {
      layers: ['L0', 'L1'],
      rules: { L1_TRIANGLE_BUDGET: { max: 0.5 } },
    });
    const report = await analyzeSceneBytes(await triangleScene(), 'triangle.glb', loaded);
    expect(report.findings.some((finding) => finding.ruleId === 'L1_TRIANGLE_BUDGET')).toBe(true);
    expect(report.checksPerformed).toEqual(['L0', 'L1']);
    expect(report.verdict).toBe('REJECT');

    const waived = applyConfigToReport(report, { waivers: [{ rule: 'L1_TRIANGLE_BUDGET', reason: 'test' }] });
    expect(waived.waiversApplied).toBe(1);
    expect(waived.findings.some((finding) => finding.ruleId === 'L1_TRIANGLE_BUDGET')).toBe(false);
    expect(waived.verdict).toBe('PASS');
  });

  it('turns a rule into a warning through config', async () => {
    const loaded = await loadProfile('prop-asset');
    loaded.profile.checks.pivot = false;
    applyConfigToProfile(loaded.profile, { rules: { L1_TRIANGLE_BUDGET: { max: 0.5 } } });
    const report = await analyzeSceneBytes(await triangleScene(), 'triangle-warn.glb', loaded);
    const configured = applyConfigToReport(report, { rules: { L1_TRIANGLE_BUDGET: 'warn' } });
    const finding = configured.findings.find((item) => item.ruleId === 'L1_TRIANGLE_BUDGET');
    expect(finding?.severity).toBe('WARN');
    expect(configured.verdict).toBe('WARN');
  });

  it('loads a config file and rejects unknown keys', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'gatekeeper-config-'));
    try {
      const path = join(directory, 'gatekeeper.config.json');
      writeFileSync(path, JSON.stringify({ extends: 'prop-asset', layers: ['L0', 'L1'], rules: { L1_TRIANGLE_BUDGET: 'error' } }));
      const config = await loadProjectConfig(path);
      expect(config?.extends).toBe('prop-asset');
      expect(config?.layers).toEqual(['L0', 'L1']);

      writeFileSync(path, JSON.stringify({ unknownKey: true }));
      await expect(loadProjectConfig(path)).rejects.toThrow('Unknown config key');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
