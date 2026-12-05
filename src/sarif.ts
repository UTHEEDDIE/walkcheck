import type { AnalysisReport } from './types.js';

export function reportToSarif(report: AnalysisReport): Record<string, unknown> {
  const rules = new Map<string, { id: string; name: string; shortDescription: { text: string } }>();
  const results = report.findings.map((finding) => {
    rules.set(finding.ruleId, {
      id: finding.ruleId,
      name: finding.ruleId,
      shortDescription: { text: finding.message },
    });
    const level = finding.severity === 'ERROR' ? 'error' : finding.severity === 'WARN' ? 'warning' : 'note';
    return {
      ruleId: finding.ruleId,
      level,
      message: { text: `${finding.message} ${finding.hint}`.trim() },
      locations: finding.position ? [{
        physicalLocation: {
          artifactLocation: { uri: report.source },
          region: { startLine: 1, startColumn: 1 },
        },
        logicalLocations: [{ fullyQualifiedName: `[${finding.position.join(', ')}]` }],
      }] : [{
        physicalLocation: { artifactLocation: { uri: report.source }, region: { startLine: 1, startColumn: 1 } },
      }],
      properties: {
        layer: finding.layer,
        measured: finding.measured,
        limit: finding.limit,
        targets: finding.targets ?? null,
        remediation: finding.remediation ?? null,
      },
    };
  });
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: {
        driver: {
          name: 'Gatekeeper',
          version: report.version,
          informationUri: 'https://github.com/UTHEEDDIE/walkcheck',
          rules: [...rules.values()],
        },
      },
      results,
    }],
  };
}
