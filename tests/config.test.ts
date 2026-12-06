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

async function degenerateScene(): Promise<Uint8Array> {
  const document = new Document();
  const buffer = document.createBuffer('buffer');
  const positions = document.createAccessor('positions', buffer)
    .setType(Accessor.Type.VEC3)
    .setArray(new Float32Array([0, 0, 0, 1, 0, 0, 2, 0, 0]));
  const indices = document.createAccessor('indices', buffer)
    .setType(Accessor.Type.SCALAR)
    .setArray(new Uint16Array([0, 1, 2]));
  const primitive = document.createPrimitive().setAttribute('POSITION', positions).setIndices(indices);
  const mesh = document.createMesh('mesh').addPrimitive(primitive);
  document.getRoot().setDefaultScene(document.createScene('scene').addChild(document.createNode('triangle').setMesh(mesh)));
  return new NodeIO().writeBinary(document);
}

async function orphanScene(): Promise<Uint8Array> {
  const document = new Document();
  const buffer = document.createBuffer('buffer');
  const positions = document.createAccessor('positions', buffer)
    .setType(Accessor.Type.VEC3)
    .setArray(new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1]));
  const indices = document.createAccessor('indices', buffer)
    .setType(Accessor.Type.SCALAR)
    .setArray(new Uint16Array([0, 1, 2]));
  const activePrimitive = document.createPrimitive().setAttribute('POSITION', positions).setIndices(indices);
  const activeMesh = document.createMesh('active').addPrimitive(activePrimitive);
  document.getRoot().setDefaultScene(document.createScene('scene').addChild(document.createNode('triangle').setMesh(activeMesh)));
  const orphanPrimitive = document.createPrimitive().setAttribute('POSITION', positions).setIndices(indices);
  document.createMesh('orphan').addPrimitive(orphanPrimitive);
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

  it('does not leak L2 findings when the config selects only L0-L1', async () => {
    const loaded = await loadProfile('game-prop');
    applyConfigToProfile(loaded.profile, { layers: ['L0', 'L1'] });
    const report = await analyzeSceneBytes(await degenerateScene(), 'degenerate-l0-l1.glb', loaded);

    expect(report.checksPerformed).toEqual(['L0', 'L1']);
    expect(report.findings.some((finding) => finding.layer === 'L2')).toBe(false);
  });

  it('does not leak L1 findings when the config selects only L0-L2', async () => {
    const loaded = await loadProfile('game-prop');
    applyConfigToProfile(loaded.profile, { layers: ['L0', 'L2'] });
    const report = await analyzeSceneBytes(await orphanScene(), 'orphan-l0-l2.glb', loaded);

    expect(report.checksPerformed).toEqual(['L0', 'L2']);
    expect(report.findings.some((finding) => finding.layer === 'L1')).toBe(false);
  });

  it('disables connector rules when L2 or L4 is not selected', async () => {
    const withL2 = await loadProfile('smogport-street-slot-50x50');
    applyConfigToProfile(withL2.profile, { layers: ['L0', 'L2', 'L3', 'L4'] });
    expect(withL2.profile.checks.connectors).toBe(true);

    const withoutL2 = await loadProfile('smogport-street-slot-50x50');
    applyConfigToProfile(withoutL2.profile, { layers: ['L0', 'L3', 'L4'] });
    expect(withoutL2.profile.checks.connectors).toBe(false);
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

      writeFileSync(path, JSON.stringify({ rules: { L1_TRIANGLE_BUDGT: { max: 1000 } } }));
      await expect(loadProjectConfig(path)).rejects.toThrow('max only applies');
      writeFileSync(path, JSON.stringify({ rules: { L1_TRIANGLE_BUDGET: { maxx: 1000 } } }));
      await expect(loadProjectConfig(path)).rejects.toThrow('Unknown config field');
      writeFileSync(path, JSON.stringify({ rules: { L2_GROUND_ALIGNMENT: 'fatal' } }));
      await expect(loadProjectConfig(path)).rejects.toThrow('severity must be');
      writeFileSync(path, JSON.stringify({ rules: { L1_VRAM_BUDGET: { maxMB: 0 } } }));
      await expect(loadProjectConfig(path)).rejects.toThrow('positive number');

      writeFileSync(path, JSON.stringify({ rules: { L1_VRAM_BUDGET: { mode: 'compressed-bptc', maxMB: 64 } } }));
      expect((await loadProjectConfig(path))?.rules?.L1_VRAM_BUDGET).toEqual({ mode: 'compressed-bptc', maxMB: 64 });

      writeFileSync(path, JSON.stringify({ waivers: [{ rule: 'L3_SINGLE_SIDED_WALLS', node: 42 }] }));
      await expect(loadProjectConfig(path)).rejects.toThrow('node must be a non-empty string');
      writeFileSync(path, JSON.stringify({ waivers: [{ rule: 'L3_SINGLE_SIDED_WALLS', typo: true }] }));
      await expect(loadProjectConfig(path)).rejects.toThrow('Unknown config field');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
