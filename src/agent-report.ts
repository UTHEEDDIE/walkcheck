import type { AnalysisReport, CompactAnalysisReport, Finding } from './types.js';
import { ConfigError } from './config.js';
import { sanitizeForAgent, sanitizeUntrustedText } from './sanitize.js';

export const DEFAULT_AGENT_MAX_FINDINGS = 25;
const LAUNCH_RULES: Record<string, string> = {
  L0_INPUT_UNREADABLE: 'INPUT_UNREADABLE',
  L0_INPUT_NOT_FILE: 'INPUT_NOT_FILE',
  L0_UNSUPPORTED_FORMAT: 'UNSUPPORTED_FORMAT',
};

export class AgentLaunchError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'AgentLaunchError';
    this.code = code;
  }
}

export function classifyLaunchError(error: unknown): AgentLaunchError {
  if (error instanceof AgentLaunchError) return error;
  if (error instanceof ConfigError) return new AgentLaunchError('INVALID_ARGUMENT', error.message);
  const message = error instanceof Error ? error.message : String(error);
  if (/profile/i.test(message)) return new AgentLaunchError('PROFILE_ERROR', message);
  if (/--max-input-mib|whole number|integer/i.test(message)) return new AgentLaunchError('INVALID_ARGUMENT', message);
  return new AgentLaunchError('LAUNCH_ERROR', message);
}

export function launchErrorFromReport(report: AnalysisReport): AgentLaunchError | null {
  if (report.stoppedAt !== 'L0') return null;
  for (const finding of report.findings) {
    const code = LAUNCH_RULES[finding.ruleId];
    if (code) return new AgentLaunchError(code, finding.message);
  }
  return null;
}

/**
 * L0 stops do not need the full repair-report renderer. Keeping this path
 * local avoids importing report-package.js (and its large copy tables) just to
 * describe an empty or malformed file.
 */
export function makeMinimalMarkdownReport(report: AnalysisReport): string {
  const lines = [
    `# Walkcheck report: ${sanitizeUntrustedText(report.source, 160)}`,
    '',
    `- Verdict: **${report.verdict}**`,
    `- Profile: \`${sanitizeUntrustedText(report.profile, 64)}\` (${sanitizeUntrustedText(report.profileName, 96)})`,
    `- Layers: ${report.checksPerformed.join(', ')}`,
    `- Source SHA-256: ${report.sourceSha256 ?? '-'}`,
    '',
    '## Findings',
    '',
  ];
  if (report.findings.length === 0) lines.push('No findings.');
  for (const finding of report.findings) {
    lines.push(
      `### ${finding.severity} ${sanitizeUntrustedText(finding.ruleId, 96)}`,
      '',
      sanitizeUntrustedText(finding.message, 2000),
      '',
      `Fix: ${sanitizeUntrustedText(finding.hint, 2000)}`,
      '',
    );
  }
  return `${lines.join('\n')}\n`;
}

export function exitCodeForReport(report: AnalysisReport, failOnWarn = false): 0 | 1 {
  if (report.verdict === 'REJECT') return 1;
  if (failOnWarn && report.findings.some((finding) => finding.severity === 'WARN')) return 1;
  return 0;
}

function trimFinding(finding: Finding): Finding {
  return finding;
}

export function compactAgentReport(report: AnalysisReport, maxFindings = DEFAULT_AGENT_MAX_FINDINGS): CompactAnalysisReport {
  // INFO rules describe successful checks. They are useful in the full HTML
  // report but are pure token overhead for an agent that only needs repairs.
  const actionable = report.findings.filter((finding) => finding.severity !== 'INFO');
  const totalFindings = actionable.length;
  const limit = Number.isFinite(maxFindings) ? Math.max(1, Math.floor(maxFindings)) : DEFAULT_AGENT_MAX_FINDINGS;
  const findings = actionable.slice(0, limit).map(trimFinding);
  const agentResults = report.agentResults?.map(({ walkableMesh: _walkableMesh, ...agent }) => agent);
  const { walkableMesh: _walkableMesh, agentResults: _agentResults, ...rest } = report;
  return sanitizeForAgent({
    ...rest,
    findings,
    ...(agentResults ? { agentResults } : {}),
    totalFindings,
    findingsTruncated: findings.length < totalFindings,
  });
}

export function agentErrorPayload(error: unknown): { error: { code: string; message: string } } {
  if (error instanceof AgentLaunchError) {
    return { error: { code: error.code, message: error.message } };
  }
  return {
    error: {
      code: 'LAUNCH_ERROR',
      message: error instanceof Error ? error.message : String(error),
    },
  };
}
