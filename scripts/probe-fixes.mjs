import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const files = [
  'файлы на обработку/более струтурированные/the_bathroom_free.glb',
  'файлы на обработку/чистый AI slop/white_mesh.glb',
  'файлы на обработку/чистый AI slop/humber_armoured_car1941-1960s.glb',
  'файлы на обработку/чистый AI slop/two_story_brick_interior.glb',
  'файлы на обработку/чистый AI slop/old_soviet_apartment_building.glb',
  'файлы на обработку/более струтурированные/city (1).glb',
  'benchmark_results/_edge_inputs/00_empty_0byte.glb',
  'файлы на обработку/более струтурированные/destroyed_cars.glb',
];
const outRoot = 'benchmark_results/_postfix_probe';
mkdirSync(outRoot, { recursive: true });
for (const [index, file] of files.entries()) {
  const out = join(outRoot, String(index));
  const run = spawnSync(process.execPath, ['dist/cli.js', 'check', file, '--profile', 'smogport-slot-50x50', '--json', '--no-html', '--max-findings', '1000', '--out', out], { encoding: 'utf8', timeout: 600000 });
  let report = null;
  try { report = JSON.parse(run.stdout); } catch { /* no report */ }
  const errors = report?.findings?.filter((finding) => finding.severity === 'ERROR') ?? [];
  const l1 = errors.filter((finding) => finding.ruleId.startsWith('L1_'));
  const l3 = errors.filter((finding) => finding.ruleId.startsWith('L3_') || finding.ruleId.startsWith('L4_')).slice(0, 8);
  console.log(JSON.stringify({
    file,
    exitCode: run.status,
    stderr: run.stderr?.slice(0, 300),
    verdict: report?.verdict,
    stoppedAt: report?.stoppedAt,
    totalFindings: report?.totalFindings,
    compactTokens: report ? Math.ceil(run.stdout.length / 4) : null,
    metrics: report?.metrics && {
      triangles: report.metrics.triangles,
      textureVramMB: report.metrics.textureVramMB,
      textureVramRawMB: report.metrics.textureVramRawMB,
      geometryVramMB: report.metrics.geometryVramMB,
      navmeshAreaM2: report.metrics.navmeshAreaM2,
      connected: report.metrics.walkableAreaPercent,
      bounds: report.metrics.boundsMeters.size,
    },
    l1: l1.map((finding) => ({ ruleId: finding.ruleId, measured: finding.measured, targets: finding.targets })),
    l3: l3.map((finding) => ({ ruleId: finding.ruleId, severity: finding.severity, measured: finding.measured, position: finding.position, targets: finding.targets })),
    l0: report?.stoppedAt === 'L0' ? report.findings.map((finding) => ({ ruleId: finding.ruleId, measured: finding.measured, message: finding.message })) : undefined,
  }, null, 2));
}
