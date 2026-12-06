import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { AnalysisReport, Finding, PolicyProfile } from './types.js';

export type LayerId = 'L0' | 'L1' | 'L2' | 'L3' | 'L4';
export type RuleSeverity = 'off' | 'warn' | 'error';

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
  rules?: Record<string, RuleSeverity | RuleOverride>;
  waivers?: Waiver[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function loadProjectConfig(path?: string): Promise<ProjectConfig | null> {
  const target = path ? resolve(path) : resolve(process.cwd(), 'gatekeeper.config.json');
  let text: string;
  try {
    text = await readFile(target, 'utf8');
  } catch (error) {
    if (!path && (error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw new Error(`Cannot read Gatekeeper config ${target}: ${error instanceof Error ? error.message : String(error)}`);
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new Error(`Gatekeeper config is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!isRecord(value)) throw new Error('Gatekeeper config root must be an object.');
  const allowed = new Set(['extends', 'layers', 'rules', 'waivers']);
  for (const key of Object.keys(value)) if (!allowed.has(key)) throw new Error(`Unknown config key: ${key}`);
  if (value.layers !== undefined && (!Array.isArray(value.layers) || value.layers.some((layer) => !['L0', 'L1', 'L2', 'L3', 'L4'].includes(String(layer))))) {
    throw new Error('config.layers must be an array of L0..L4.');
  }
  if (value.rules !== undefined && !isRecord(value.rules)) throw new Error('config.rules must be an object.');
  if (value.waivers !== undefined && !Array.isArray(value.waivers)) throw new Error('config.waivers must be an array.');
  for (const [index, waiver] of (value.waivers ?? []).entries()) {
    if (!isRecord(waiver) || typeof waiver.rule !== 'string' || !waiver.rule) throw new Error(`config.waivers[${index}].rule must be a non-empty string.`);
  }
  return value as ProjectConfig;
}

export function applyConfigToProfile(profile: PolicyProfile, config: ProjectConfig | null): void {
  if (!config) return;
  if (config.layers) {
    const layers = new Set(config.layers);
    profile.checks.performance = layers.has('L1');
    profile.checks.scale = layers.has('L2');
    profile.checks.pivot = layers.has('L2');
    profile.checks.walkability = layers.has('L3') || layers.has('L4');
    if (!profile.checks.walkability) profile.requiredNodes = [];
    if (!layers.has('L3')) profile.walkabilityConfig.minimumHoleAreaM2 = Number.POSITIVE_INFINITY;
    // Connector positions are L2 rules and routes are L4 rules. Without both
    // selected layers the connector check cannot be reported honestly.
    if (profile.checks.connectors && (!layers.has('L2') || !layers.has('L4'))) {
      profile.checks.connectors = false;
    }
  }
  for (const [rule, raw] of Object.entries(config.rules ?? {})) {
    const ruleConfig: RuleOverride = typeof raw === 'string' ? { severity: raw } : raw;
    if (rule === 'L1_TRIANGLE_BUDGET' && ruleConfig.max !== undefined) profile.budgets.maxTriangles = ruleConfig.max;
    if (rule === 'L1_DRAW_CALL_BUDGET' && ruleConfig.max !== undefined) profile.budgets.maxDrawCalls = ruleConfig.max;
    if (rule === 'L1_VRAM_BUDGET') {
      if (ruleConfig.maxMB !== undefined) profile.budgets.maxVramMB = ruleConfig.maxMB;
      if (ruleConfig.mode !== undefined) {
        profile.budgets.vramMode = ruleConfig.mode === 'raw-rgba8' ? 'raw-rgba8' : 'compressed-engine';
        profile.budgets.textureCompressionRatio = ruleConfig.ratio ?? (ruleConfig.mode === 'compressed-bptc' ? 6 : 4);
      }
    }
    if (rule === 'L1_TEXTURE_SIZE' && ruleConfig.maxDim !== undefined) profile.budgets.maxTextureSize = ruleConfig.maxDim;
  }
}

function waiverMatches(finding: Finding, waiver: Waiver): boolean {
  if (finding.ruleId !== waiver.rule) return false;
  const nodeNames = finding.targets?.nodeNames ?? [];
  const materialNames = finding.targets?.materialNames ?? [];
  if (waiver.node && !nodeNames.some((name) => name === waiver.node || name.includes(waiver.node!))) return false;
  if (waiver.material && !materialNames.some((name) => name === waiver.material || name.includes(waiver.material!))) return false;
  return true;
}

export function applyConfigToReport(report: AnalysisReport, config: ProjectConfig | null): AnalysisReport {
  if (!config) return report;
  const waivers = config.waivers ?? [];
  let waived = 0;
  const kept: Finding[] = [];
  for (const finding of report.findings) {
    if (waivers.some((waiver) => waiverMatches(finding, waiver))) {
      waived += 1;
      continue;
    }
    const override = config.rules?.[finding.ruleId];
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
