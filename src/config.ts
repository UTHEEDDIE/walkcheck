import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { AnalysisReport, Finding, PolicyProfile } from './types.js';

export type LayerId = 'L0' | 'L1' | 'L2' | 'L3' | 'L4';
export type RuleSeverity = 'off' | 'warn' | 'error';

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export interface RuleOverride {
  severity?: RuleSeverity;
  max?: number;
  maxMB?: number;
  maxDim?: number;
  mode?: 'raw-rgba8' | 'compressed-engine' | 'compressed-bptc';
  ratio?: number;
}

export interface Waiver {
  rule: string;
  node?: string;
  material?: string;
  reason?: string;
}

export interface ProjectConfig {
  extends?: string;
  layers?: LayerId[];
  budgets?: Partial<PolicyProfile['budgets']>;
  boundsMeters?: Partial<PolicyProfile['boundsMeters']>;
  rules?: Record<string, RuleSeverity | RuleOverride>;
  waivers?: Waiver[];
}

const RULE_OVERRIDE_KEYS = new Set(['severity', 'max', 'maxMB', 'maxDim', 'mode', 'ratio']);
const SEVERITIES = new Set(['off', 'warn', 'error']);
const VRAM_MODES = new Set(['raw-rgba8', 'compressed-engine', 'compressed-bptc']);
const TRIANGLE_OR_DRAW_RULES = new Set(['L1_TRIANGLE_BUDGET', 'L1_DRAW_CALL_BUDGET']);
const VRAM_RULES = new Set(['L1_VRAM_BUDGET']);
const TEXTURE_RULES = new Set(['L1_TEXTURE_SIZE']);
const BUDGET_KEYS = new Set([
  'maxTriangles', 'maxTrianglesWarn', 'maxDrawCalls', 'maxVramMB',
  'maxTextureSize', 'vramMode', 'textureCompressionRatio',
]);
const BOUNDS_KEYS = new Set([
  'maxX', 'maxY', 'maxZ', 'maxPivotOffsetMeters',
  'maxGroundOffsetMeters', 'minLargestDimensionMeters',
]);
const RULE_ALIASES: Record<string, string> = {
  L1_DOUBLE_SIDED_LARGE: 'L1_DOUBLE_SIDED_HEAVY',
};
const warnedRuleAliases = new Set<string>();

export function normalizeRuleId(rule: string): string {
  return RULE_ALIASES[rule] ?? rule;
}

function warnRuleAlias(rule: string): void {
  if (!Object.hasOwn(RULE_ALIASES, rule) || warnedRuleAliases.has(rule)) return;
  warnedRuleAliases.add(rule);
  process.stderr.write(`walkcheck: config rule ${rule} is deprecated; use ${RULE_ALIASES[rule]}. The old name is accepted for one minor release.\n`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateRuleOverride(rule: string, raw: unknown): void {
  const canonicalRule = normalizeRuleId(rule);
  const override = typeof raw === 'string' ? { severity: raw } : raw;
  if (!isRecord(override)) {
    throw new Error(`config.rules.${rule} must be a severity string or an object.`);
  }
  for (const key of Object.keys(override)) {
    if (!RULE_OVERRIDE_KEYS.has(key)) throw new Error(`Unknown config field config.rules.${rule}.${key}.`);
  }
  if (override.severity !== undefined
    && (typeof override.severity !== 'string' || !SEVERITIES.has(override.severity))) {
    throw new Error(`config.rules.${rule}.severity must be off, warn, or error.`);
  }
  const numeric = (key: 'max' | 'maxMB' | 'maxDim' | 'ratio'): number | undefined => {
    const value = override[key];
    if (value === undefined) return undefined;
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
      throw new Error(`config.rules.${rule}.${key} must be a positive number.`);
    }
    return value;
  };
  const max = numeric('max');
  const maxMB = numeric('maxMB');
  const maxDim = numeric('maxDim');
  const ratio = numeric('ratio');
  if (max !== undefined && !TRIANGLE_OR_DRAW_RULES.has(canonicalRule)) {
    throw new Error(`config.rules.${rule}.max only applies to L1_TRIANGLE_BUDGET or L1_DRAW_CALL_BUDGET.`);
  }
  if (maxMB !== undefined && !VRAM_RULES.has(canonicalRule)) {
    throw new Error(`config.rules.${rule}.maxMB only applies to L1_VRAM_BUDGET.`);
  }
  if (maxDim !== undefined && !TEXTURE_RULES.has(canonicalRule)) {
    throw new Error(`config.rules.${rule}.maxDim only applies to L1_TEXTURE_SIZE.`);
  }
  if (ratio !== undefined && !VRAM_RULES.has(canonicalRule)) {
    throw new Error(`config.rules.${rule}.ratio only applies to L1_VRAM_BUDGET.`);
  }
  if (override.mode !== undefined) {
    if (!VRAM_RULES.has(canonicalRule)) throw new Error(`config.rules.${rule}.mode only applies to L1_VRAM_BUDGET.`);
    if (typeof override.mode !== 'string' || !VRAM_MODES.has(override.mode)) {
      throw new Error(`config.rules.${rule}.mode must be raw-rgba8, compressed-engine, or compressed-bptc.`);
    }
    if (override.mode === 'raw-rgba8' && ratio !== undefined && ratio !== 1) {
      throw new Error('config.rules.L1_VRAM_BUDGET.ratio cannot be used with raw-rgba8 mode.');
    }
  }
}

function validatePartialNumbers(
  value: unknown,
  allowedKeys: Set<string>,
  label: string,
  nonNegativeKeys: Set<string> = new Set(),
): asserts value is Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`config.${label} must be an object.`);
  for (const key of Object.keys(value)) {
    if (!allowedKeys.has(key)) throw new Error(`Unknown config field config.${label}.${key}.`);
    if (key === 'vramMode') {
      if (value[key] !== 'raw-rgba8' && value[key] !== 'compressed-engine') {
        throw new Error('config.budgets.vramMode must be raw-rgba8 or compressed-engine.');
      }
      continue;
    }
    const number = value[key];
    const minimum = nonNegativeKeys.has(key) ? 0 : key === 'textureCompressionRatio' ? 1 : Number.MIN_VALUE;
    if (typeof number !== 'number' || !Number.isFinite(number) || number < minimum) {
      const rule = nonNegativeKeys.has(key) ? 'a finite non-negative number' : key === 'textureCompressionRatio' ? 'a finite number of at least 1' : 'a positive finite number';
      throw new Error(`config.${label}.${key} must be ${rule}.`);
    }
  }
}

function numericRuleOverride(raw: RuleSeverity | RuleOverride | undefined, key: keyof RuleOverride): number | undefined {
  if (!raw || typeof raw === 'string') return undefined;
  const value = raw[key];
  return typeof value === 'number' ? value : undefined;
}

export function parseProjectConfig(value: unknown): ProjectConfig {
  try {
    return parseProjectConfigValue(value);
  } catch (error) {
    if (error instanceof ConfigError) throw error;
    throw new ConfigError(error instanceof Error ? error.message : String(error));
  }
}

function parseProjectConfigValue(value: unknown): ProjectConfig {
  if (!isRecord(value)) throw new Error('Walkcheck config root must be an object.');
  const allowed = new Set(['extends', 'layers', 'budgets', 'boundsMeters', 'rules', 'waivers']);
  for (const key of Object.keys(value)) if (!allowed.has(key)) throw new Error(`Unknown config key: ${key}`);
  if (value.extends !== undefined && (typeof value.extends !== 'string' || !value.extends.trim())) {
    throw new Error('config.extends must be a non-empty profile ID or path.');
  }
  if (value.layers !== undefined && (!Array.isArray(value.layers) || value.layers.some((layer) => !['L0', 'L1', 'L2', 'L3', 'L4'].includes(String(layer))))) {
    throw new Error('config.layers must be an array of L0..L4.');
  }
  if (Array.isArray(value.layers) && value.layers.length === 0) {
    throw new Error('config.layers cannot be empty; omit it to use the profile layers.');
  }
  if (Array.isArray(value.layers) && new Set(value.layers).size !== value.layers.length) {
    throw new Error('config.layers cannot contain duplicate layers.');
  }
  if (value.budgets !== undefined) validatePartialNumbers(value.budgets, BUDGET_KEYS, 'budgets');
  if (value.boundsMeters !== undefined) validatePartialNumbers(value.boundsMeters, BOUNDS_KEYS, 'boundsMeters', BOUNDS_KEYS);
  if (isRecord(value.budgets) && value.budgets.vramMode === 'raw-rgba8'
    && typeof value.budgets.textureCompressionRatio === 'number' && value.budgets.textureCompressionRatio !== 1) {
    throw new Error('config.budgets.textureCompressionRatio must be 1 with raw-rgba8 mode.');
  }
  if (value.rules !== undefined && !isRecord(value.rules)) throw new Error('config.rules must be an object.');
  for (const [rule, override] of Object.entries(value.rules ?? {})) {
    validateRuleOverride(rule, override);
  }
  const budgets = (value.budgets ?? {}) as Record<string, unknown>;
  const rules = (value.rules ?? {}) as Record<string, RuleSeverity | RuleOverride>;
  for (const rule of Object.keys(rules)) warnRuleAlias(rule);
  const duplicateBudget = [
    ['maxTriangles', 'L1_TRIANGLE_BUDGET', 'max'],
    ['maxDrawCalls', 'L1_DRAW_CALL_BUDGET', 'max'],
    ['maxVramMB', 'L1_VRAM_BUDGET', 'maxMB'],
    ['maxTextureSize', 'L1_TEXTURE_SIZE', 'maxDim'],
  ] as const;
  for (const [budgetKey, rule, ruleKey] of duplicateBudget) {
    if (budgets[budgetKey] !== undefined && numericRuleOverride(rules[rule], ruleKey) !== undefined) {
      throw new Error(`Set ${budgetKey} either in config.budgets or config.rules.${rule}, not both.`);
    }
  }
  const vramRule = rules.L1_VRAM_BUDGET;
  if (vramRule && typeof vramRule !== 'string') {
    if (budgets.vramMode !== undefined && vramRule.mode !== undefined) {
      throw new Error('Set VRAM mode either in config.budgets.vramMode or config.rules.L1_VRAM_BUDGET.mode, not both.');
    }
    if (budgets.textureCompressionRatio !== undefined && (vramRule.ratio !== undefined || vramRule.mode !== undefined)) {
      throw new Error('Set texture compression either in config.budgets or config.rules.L1_VRAM_BUDGET, not both.');
    }
  }
  const configuredTriangleLimit = typeof budgets.maxTriangles === 'number'
    ? budgets.maxTriangles
    : numericRuleOverride(rules.L1_TRIANGLE_BUDGET, 'max');
  if (typeof budgets.maxTrianglesWarn === 'number' && configuredTriangleLimit !== undefined
    && budgets.maxTrianglesWarn > configuredTriangleLimit) {
    throw new Error('config.budgets.maxTrianglesWarn cannot exceed the effective maxTriangles.');
  }
  if (value.waivers !== undefined && !Array.isArray(value.waivers)) throw new Error('config.waivers must be an array.');
  for (const [index, waiver] of (value.waivers ?? []).entries()) {
    if (!isRecord(waiver) || typeof waiver.rule !== 'string' || !waiver.rule) {
      throw new Error(`config.waivers[${index}].rule must be a non-empty string.`);
    }
    for (const key of Object.keys(waiver)) {
      if (!['rule', 'node', 'material', 'reason'].includes(key)) {
        throw new Error(`Unknown config field config.waivers[${index}].${key}.`);
      }
    }
    for (const key of ['node', 'material', 'reason'] as const) {
      if (waiver[key] !== undefined && (typeof waiver[key] !== 'string' || !waiver[key].trim())) {
        throw new Error(`config.waivers[${index}].${key} must be a non-empty string when provided.`);
      }
    }
  }
  return value as ProjectConfig;
}

export async function loadProjectConfig(path?: string): Promise<ProjectConfig | null> {
  const target = path ? resolve(path) : resolve(process.cwd(), 'walkcheck.config.json');
  let text: string;
  try {
    text = await readFile(target, 'utf8');
  } catch (error) {
    if (!path && (error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw new ConfigError(`Cannot read Walkcheck config ${target}: ${error instanceof Error ? error.message : String(error)}`);
  }
  let value: unknown;
  try {
    text = text.replace(/^\uFEFF/, '');
    value = JSON.parse(text);
  } catch (error) {
    throw new ConfigError(`Walkcheck config is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  return parseProjectConfig(value);
}

export function applyConfigToProfile(profile: PolicyProfile, config: ProjectConfig | null): void {
  if (!config) return;
  if (config.layers) {
    const layers = new Set(config.layers);
    const wantsWalkability = layers.has('L3') || layers.has('L4');
    if (wantsWalkability && profile.agents.length === 0) {
      throw new ConfigError(`config.layers selects L3/L4 but profile "${profile.id}" has no navigation agents. Use a walkability profile or create a project profile with agents.`);
    }
    profile.checks.performance = layers.has('L1');
    profile.checks.scale = layers.has('L2');
    profile.checks.pivot = layers.has('L2');
    profile.checks.walkability = wantsWalkability;
    if (!profile.checks.walkability) profile.requiredNodes = [];
    if (!layers.has('L3')) profile.walkabilityConfig.minimumHoleAreaM2 = Number.POSITIVE_INFINITY;
    // Connector positions are L2 rules and routes are L4 rules. Without both
    // selected layers the connector check cannot be reported honestly.
    if (profile.checks.connectors && (!layers.has('L2') || !layers.has('L4'))) {
      profile.checks.connectors = false;
    }
  }
  const previousVramMode = profile.budgets.vramMode;
  const configuredBudgets = config.budgets ?? {};
  Object.assign(profile.budgets, configuredBudgets);
  if (configuredBudgets.vramMode !== undefined && configuredBudgets.textureCompressionRatio === undefined) {
    // The mode changes the default estimate. Without an explicit ratio, an
    // inherited ratio from the previous mode would make the new mode a no-op
    // (raw -> compressed kept 1:1, compressed -> raw kept 4:1).
    if (configuredBudgets.vramMode === 'raw-rgba8') {
      profile.budgets.textureCompressionRatio = 1;
    } else if (previousVramMode !== 'compressed-engine') {
      profile.budgets.textureCompressionRatio = 4;
    }
  } else if (configuredBudgets.vramMode === undefined
    && configuredBudgets.textureCompressionRatio !== undefined
    && profile.budgets.vramMode === 'raw-rgba8') {
    throw new ConfigError('config.budgets.textureCompressionRatio requires a compressed VRAM mode.');
  }
  Object.assign(profile.boundsMeters, config.boundsMeters ?? {});
  for (const [rawRule, raw] of Object.entries(config.rules ?? {})) {
    const rule = normalizeRuleId(rawRule);
    const ruleConfig: RuleOverride = typeof raw === 'string' ? { severity: raw } : raw;
    if (rule === 'L1_TRIANGLE_BUDGET' && ruleConfig.max !== undefined) profile.budgets.maxTriangles = ruleConfig.max;
    if (rule === 'L1_DRAW_CALL_BUDGET' && ruleConfig.max !== undefined) profile.budgets.maxDrawCalls = ruleConfig.max;
    if (rule === 'L1_VRAM_BUDGET') {
      if (ruleConfig.maxMB !== undefined) profile.budgets.maxVramMB = ruleConfig.maxMB;
      if (ruleConfig.mode !== undefined) {
        profile.budgets.vramMode = ruleConfig.mode === 'raw-rgba8' ? 'raw-rgba8' : 'compressed-engine';
        profile.budgets.textureCompressionRatio = ruleConfig.ratio ?? (ruleConfig.mode === 'compressed-bptc' ? 6 : 4);
      } else if (ruleConfig.ratio !== undefined) {
        if (profile.budgets.vramMode === 'raw-rgba8' && ruleConfig.ratio !== 1) {
          throw new ConfigError('config.rules.L1_VRAM_BUDGET.ratio requires a compressed VRAM mode.');
        }
        profile.budgets.textureCompressionRatio = ruleConfig.ratio;
      }
    }
    if (rule === 'L1_TEXTURE_SIZE' && ruleConfig.maxDim !== undefined) profile.budgets.maxTextureSize = ruleConfig.maxDim;
  }
  if (profile.budgets.maxTrianglesWarn !== undefined
    && profile.budgets.maxTrianglesWarn > profile.budgets.maxTriangles) {
    if (config.budgets?.maxTrianglesWarn !== undefined) {
      throw new ConfigError('Effective maxTrianglesWarn cannot exceed maxTriangles.');
    }
    // A lower project/CLI hard limit makes the preset's higher warning
    // threshold unusable. Drop that inherited warning instead of rejecting a
    // valid hard-limit override.
    delete profile.budgets.maxTrianglesWarn;
  }
}

export interface CommandLineBudgetOverrides {
  maxTriangles?: number;
  maxDrawCalls?: number;
  maxVramMB?: number;
  maxTextureSize?: number;
}

/** CLI budget flags take precedence over project-file values without mutating the loaded config. */
export function withCommandLineBudgetOverrides(
  config: ProjectConfig | null,
  overrides: CommandLineBudgetOverrides,
): ProjectConfig | null {
  const supplied = Object.fromEntries(Object.entries(overrides).filter(([, value]) => value !== undefined));
  if (Object.keys(supplied).length === 0) return config;
  const budgets = { ...(config?.budgets ?? {}), ...supplied } as NonNullable<ProjectConfig['budgets']>;
  const rules = { ...(config?.rules ?? {}) };
  const legacyKeys: Array<[keyof CommandLineBudgetOverrides, string, keyof RuleOverride]> = [
    ['maxTriangles', 'L1_TRIANGLE_BUDGET', 'max'],
    ['maxDrawCalls', 'L1_DRAW_CALL_BUDGET', 'max'],
    ['maxVramMB', 'L1_VRAM_BUDGET', 'maxMB'],
    ['maxTextureSize', 'L1_TEXTURE_SIZE', 'maxDim'],
  ];
  for (const [overrideKey, rule, field] of legacyKeys) {
    if (overrides[overrideKey] === undefined) continue;
    const existing = rules[rule];
    if (!existing || typeof existing === 'string') continue;
    const updated = { ...existing };
    delete updated[field];
    if (Object.keys(updated).length === 0) delete rules[rule];
    else rules[rule] = updated;
  }
  if (overrides.maxTriangles !== undefined && budgets.maxTrianglesWarn !== undefined
    && budgets.maxTrianglesWarn > overrides.maxTriangles) {
    delete budgets.maxTrianglesWarn;
  }
  return { ...(config ?? {}), budgets, rules };
}

function waiverMatches(finding: Finding, waiver: Waiver): boolean {
  if (normalizeRuleId(finding.ruleId) !== normalizeRuleId(waiver.rule)) return false;
  const nodeNames = finding.targets?.nodeNames ?? [];
  const materialNames = finding.targets?.materialNames ?? [];
  if (waiver.node && !nodeNames.some((name) => name === waiver.node || name.includes(waiver.node!))) return false;
  if (waiver.material && !materialNames.some((name) => name === waiver.material || name.includes(waiver.material!))) return false;
  return true;
}

export function applyConfigToReport(report: AnalysisReport, config: ProjectConfig | null): AnalysisReport {
  if (!config) return report;
  const waivers = config.waivers ?? [];
  const normalizedRules = new Map<string, RuleSeverity | RuleOverride>();
  for (const [rule, override] of Object.entries(config.rules ?? {})) {
    normalizedRules.set(normalizeRuleId(rule), override);
  }
  let waived = 0;
  const kept: Finding[] = [];
  for (const finding of report.findings) {
    // Structural L0 errors are never waivable or demotable. Turning a malformed
    // or empty scene into PASS would make the report lie about the file.
    const protectedL0 = finding.layer === 'L0' && finding.severity === 'ERROR';
    if (!protectedL0 && waivers.some((waiver) => waiverMatches(finding, waiver))) {
      waived += 1;
      continue;
    }
    const override = protectedL0
      ? undefined
      : config.rules?.[finding.ruleId] ?? normalizedRules.get(normalizeRuleId(finding.ruleId));
    const severity = typeof override === 'string' ? override : override?.severity;
    if (severity === 'off') continue;
    if (severity === 'warn' || severity === 'error') finding.severity = severity === 'error' ? 'ERROR' : 'WARN';
    kept.push(finding);
  }
  const rank = { ERROR: 0, WARN: 1, INFO: 2 } as const;
  kept.sort((a, b) => rank[a.severity] - rank[b.severity]);
  report.findings = kept;
  report.verdict = kept.some((finding) => finding.severity === 'ERROR')
    ? 'REJECT'
    : kept.some((finding) => finding.severity === 'WARN') ? 'WARN' : 'PASS';
  if (waived > 0) report.waiversApplied = waived;
  return report;
}
