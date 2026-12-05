import type { AnalysisReport } from './types.js';

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderWalkableSvg(report: AnalysisReport): string {
  const mesh = report.agentResults?.[0]?.walkableMesh ?? report.walkableMesh;
  const positions = mesh?.positions ?? [];
  const indices = mesh?.indices ?? [];
  if (positions.length < 9 || indices.length < 3) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="100%" height="100%" fill="#111"/><text x="20" y="40" fill="#eee" font-family="monospace">No walkable mesh in this report</text></svg>\n`;
  }
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let index = 0; index + 2 < positions.length; index += 3) {
    minX = Math.min(minX, positions[index]);
    maxX = Math.max(maxX, positions[index]);
    minZ = Math.min(minZ, positions[index + 2]);
    maxZ = Math.max(maxZ, positions[index + 2]);
  }
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxZ - minZ);
  const scale = Math.min(900 / width, 600 / height);
  const project = (x: number, z: number): [number, number] => [24 + (x - minX) * scale, 24 + (z - minZ) * scale];
  const polygons: string[] = [];
  for (let index = 0; index + 2 < indices.length; index += 3) {
    const a = project(positions[indices[index] * 3], positions[indices[index] * 3 + 2]);
    const b = project(positions[indices[index + 1] * 3], positions[indices[index + 1] * 3 + 2]);
    const c = project(positions[indices[index + 2] * 3], positions[indices[index + 2] * 3 + 2]);
    polygons.push(`<polygon points="${a[0]},${a[1]} ${b[0]},${b[1]} ${c[0]},${c[1]}" fill="#3ddc84" fill-opacity="0.35" stroke="#3ddc84" stroke-opacity="0.25" stroke-width="1"/>`);
  }
  const markers = report.findings
    .filter((finding) => finding.position && (finding.layer === 'L3' || finding.layer === 'L4'))
    .slice(0, 80)
    .map((finding) => {
      const [x, y] = project(finding.position![0], finding.position![2]);
      const color = finding.severity === 'ERROR' ? '#ff4d4d' : '#ffb020';
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${color}"><title>${escapeXml(`${finding.ruleId}: ${finding.message}`)}</title></circle>`;
    });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(24 * 2 + width * scale)}" height="${Math.ceil(24 * 2 + height * scale)}" viewBox="0 0 ${Math.ceil(24 * 2 + width * scale)} ${Math.ceil(24 * 2 + height * scale)}">
<rect width="100%" height="100%" fill="#111"/>
<text x="16" y="18" fill="#eee" font-family="monospace" font-size="12">${escapeXml(report.source)} — green: walkable, red/orange: L3/L4 findings</text>
${polygons.join('\n')}
${markers.join('\n')}
</svg>\n`;
}
