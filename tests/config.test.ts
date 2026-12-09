import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Accessor, Document, NodeIO } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';
import { analyzeSceneBytes } from '../src/analysis.js';
import { applyConfigToProfile, applyConfigToReport, loadProjectConfig, normalizeRuleId, parseProjectConfig } from '../src/config.js';
import { loadProfile, parsePolicyProfile } from '../src/profile.js';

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
  it('applies direct budget and bounds settings to the effective profile', async () => {
    const config = parseProjectConfig({
      extends: 'game-prop',
      budgets: {
        maxTriangles: 180000,
        maxTrianglesWarn: 120000,
        maxDrawCalls: 48,
        maxVramMB: 96,
        maxTextureSize: 4096,
        vramMode: 'compressed-engine',
        textureCompressionRatio: 5,
      },
      boundsMeters: { maxX: 24, maxPivotOffsetMeters: 0.2, maxGroundOffsetMeters: 0.15 },
    });
    const loaded = await loadProfile('game-prop');
    applyConfigToProfile(loaded.profile, config);
    const report = await analyzeSceneBytes(await triangleScene(), 'configured.glb', loaded);

    expect(report.profileBudgets).toMatchObject({ maxTriangles: 180000, maxTrianglesWarn: 120000, maxDrawCalls: 48, maxVramMB: 96, maxTextureSize: 4096, textureCompressionRatio: 5 });
    expect(report.profileBounds).toMatchObject({ maxX: 24, maxPivotOffsetMeters: 0.2, maxGroundOffsetMeters: 0.15 });
  });

  it('keeps the documented full config example compatible with the loader', async () => {
    const examplePath = fileURLToPath(new URL('../docs/walkcheck.config.example.json', import.meta.url));
    const config = await loadProjectConfig(examplePath);
    const loaded = await loadProfile(config?.extends);
    applyConfigToProfile(loaded.profile, config);
    expect(loaded.profile.budgets).toMatchObject({ maxTriangles: 180000, maxDrawCalls: 96, maxVramMB: 64, maxTextureSize: 4096 });
    expect(loaded.profile.boundsMeters).toMatchObject({ maxX: 50, maxPivotOffsetMeters: 0.25, maxGroundOffsetMeters: 0.25 });
  });

  it('rejects duplicate budget sources, invalid limits, and malformed config roots', () => {
    expect(() => parseProjectConfig(null)).toThrow('root must be an object');
    expect(() => parseProjectConfig({ budgets: { maxTriangles: 0 } })).toThrow('positive finite number');
    expect(() => parseProjectConfig({ budgets: { maxX: 10 } })).toThrow('Unknown config field');
    expect(() => parseProjectConfig({ budgets: { maxTriangles: 100, maxTrianglesWarn: 101 } })).toThrow('cannot exceed');
    expect(() => parseProjectConfig({ budgets: { maxTriangles: 100 }, rules: { L1_TRIANGLE_BUDGET: { max: 50 } } })).toThrow('either in config.budgets or');
    expect(() => parseProjectConfig({ budgets: { vramMode: 'raw-rgba8', textureCompressionRatio: 4 } })).toThrow('must be 1 with raw-rgba8');
    expect(() => parseProjectConfig({ rules: { L1_VRAM_BUDGET: { mode: 'raw-rgba8', ratio: 4 } } })).toThrow('cannot be used with raw-rgba8');
    expect(parseProjectConfig({ rules: { L1_VRAM_BUDGET: { mode: 'raw-rgba8', ratio: 1 } } })).toBeTruthy();
    expect(() => parseProjectConfig({ layers: [] })).toThrow('cannot be empty');
    expect(() => parseProjectConfig({ layers: ['L0', 'L0'] })).toThrow('duplicate');
  });

  it('keeps L1_DOUBLE_SIDED_LARGE as a working config alias', () => {
    expect(normalizeRuleId('L1_DOUBLE_SIDED_LARGE')).toBe('L1_DOUBLE_SIDED_HEAVY');
    const report = {
      version: '0.1.0',
      verdict: 'WARN',
      source: 'alias.glb',
      sourceSha256: null,
      profile: 'game-prop',
      profileName: 'Game prop',
      profileSha256: 'x',
      assetType: 'prop',
      checksPerformed: ['L0', 'L1'],
      profileBounds: { maxX: 20, maxY: 20, maxZ: 20, maxPivotOffsetMeters: 0.05, maxGroundOffsetMeters: 0.05, minLargestDimensionMeters: 0 },
      profileBudgets: { maxTriangles: 50000, maxDrawCalls: 16, maxVramMB: 32, maxTextureSize: 2048 },
      metrics: null,
      findings: [{ ruleId: 'L1_DOUBLE_SIDED_HEAVY', layer: 'L1', severity: 'WARN', measured: 3, limit: 2, message: 'm', hint: 'h' }],
      agentResults: [],
    } as const;
    const updated = applyConfigToReport(structuredClone(report) as never, { rules: { L1_DOUBLE_SIDED_LARGE: 'off' } });
    expect(updated.findings).toEqual([]);
    expect(updated.verdict).toBe('PASS');
  });

  it('applies a ratio-only VRAM rule and rejects it for raw texture estimates', async () => {
    const compressed = await loadProfile('game-prop');
    applyConfigToProfile(compressed.profile, { rules: { L1_VRAM_BUDGET: { ratio: 6 } } });
    expect(compressed.profile.budgets.textureCompressionRatio).toBe(6);

    const raw = await loadProfile('web-commerce');
    expect(() => applyConfigToProfile(raw.profile, { rules: { L1_VRAM_BUDGET: { ratio: 6 } } })).toThrow('requires a compressed VRAM mode');
    const rawNoop = await loadProfile('web-commerce');
    applyConfigToProfile(rawNoop.profile, { rules: { L1_VRAM_BUDGET: { ratio: 1 } } });
    expect(rawNoop.profile.budgets.textureCompressionRatio).toBe(1);
  });

  it('applies the documented default ratio when a budget mode changes', async () => {
    const raw = await loadProfile('web-commerce');
    applyConfigToProfile(raw.profile, { budgets: { vramMode: 'compressed-engine' } });
    expect(raw.profile.budgets).toMatchObject({ vramMode: 'compressed-engine', textureCompressionRatio: 4 });

    const compressed = await loadProfile('game-prop');
    applyConfigToProfile(compressed.profile, { budgets: { vramMode: 'raw-rgba8' } });
    expect(compressed.profile.budgets).toMatchObject({ vramMode: 'raw-rgba8', textureCompressionRatio: 1 });

    const ratioOnly = await loadProfile('web-commerce');
    expect(() => applyConfigToProfile(ratioOnly.profile, { budgets: { textureCompressionRatio: 4 } }))
      .toThrow('requires a compressed VRAM mode');
  });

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

  it('rejects a profile with raw VRAM and a compression ratio', () => {
    const source = JSON.parse(readFileSync(fileURLToPath(new URL('../policy-profiles/game-prop.json', import.meta.url)), 'utf8')) as Record<string, any>;
    source.budgets.vramMode = 'raw-rgba8';
    source.budgets.textureCompressionRatio = 4;
    expect(() => parsePolicyProfile(source)).toThrow('must be 1 with raw-rgba8');
  });

  it('accepts a UTF-8 BOM in a custom profile', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-profile-bom-'));
    try {
      const source = JSON.parse(readFileSync(fileURLToPath(new URL('../policy-profiles/game-prop.json', import.meta.url)), 'utf8')) as { id: string; name: string };
      source.id = 'bom-prop';
      source.name = 'BOM prop';
      const path = join(directory, 'bom-prop.json');
      writeFileSync(path, `\uFEFF${JSON.stringify(source)}`);
      const loaded = await loadProfile(path);
      expect(loaded.profile.id).toBe('bom-prop');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('never suppresses structural L0 errors through rules or waivers', async () => {
    const loaded = await loadProfile('game-prop');
    const byRule = await analyzeSceneBytes(new Uint8Array(0), 'empty-rule.glb', loaded);
    const ruleReport = applyConfigToReport(byRule, { rules: { L0_GLB_INVALID_HEADER: 'off' } });
    expect(ruleReport.verdict).toBe('REJECT');
    expect(ruleReport.findings.map((finding) => finding.ruleId)).toContain('L0_GLB_INVALID_HEADER');

    const byWaiver = await analyzeSceneBytes(new Uint8Array(0), 'empty-waiver.glb', loaded);
    const waiverReport = applyConfigToReport(byWaiver, { waivers: [{ rule: 'L0_GLB_INVALID_HEADER', reason: 'audit' }] });
    expect(waiverReport.verdict).toBe('REJECT');
    expect(waiverReport.findings.map((finding) => finding.ruleId)).toContain('L0_GLB_INVALID_HEADER');
    expect(waiverReport.waiversApplied).toBeUndefined();
  });

  it('rejects enabling L3/L4 on a profile without navigation agents', async () => {
    const loaded = await loadProfile('game-prop');
    expect(() => applyConfigToProfile(loaded.profile, { layers: ['L0', 'L1', 'L2', 'L3', 'L4'] }))
      .toThrow('has no navigation agents');
  });

  it('loads a config file and rejects unknown keys', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'walkcheck-config-'));
    try {
      const path = join(directory, 'walkcheck.config.json');
      writeFileSync(path, JSON.stringify({ extends: 'prop-asset', layers: ['L0', 'L1'], rules: { L1_TRIANGLE_BUDGET: 'error' } }));
      const config = await loadProjectConfig(path);
      expect(config?.extends).toBe('prop-asset');
      expect(config?.layers).toEqual(['L0', 'L1']);

      writeFileSync(path, JSON.stringify({ unknownKey: true }));
      await expect(loadProjectConfig(path)).rejects.toThrow('Unknown config key');

      writeFileSync(path, '');
      await expect(loadProjectConfig(path)).rejects.toThrow('not valid JSON');
      writeFileSync(path, 'null');
      await expect(loadProjectConfig(path)).rejects.toThrow('root must be an object');
      writeFileSync(path, '\uFEFF{"extends":"game-prop","budgets":{"maxTriangles":90000}}');
      expect((await loadProjectConfig(path))?.budgets?.maxTriangles).toBe(90000);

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
