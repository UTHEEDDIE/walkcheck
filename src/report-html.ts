import { createHash } from 'node:crypto';
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import type { AnalysisReport } from './types.js';
import { canonicalAgentName, canonicalFinding } from './report-copy.js';
import { UI_COPY, UI_LANGUAGES } from './ui-locales.js';

function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character);
}

async function viewerBundle(): Promise<string> {
  let entry = fileURLToPath(new URL('./viewer-entry.js', import.meta.url));
  try {
    await access(entry);
  } catch {
    entry = fileURLToPath(new URL('./viewer-entry.ts', import.meta.url));
  }
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: ['es2022'],
    minify: true,
    legalComments: 'none',
  });
  const output = result.outputFiles[0];
  if (!output) throw new Error('Не удалось собрать встроенный Three.js viewer.');
  return output.text;
}

export async function generateReportHtml(
  report: AnalysisReport,
  scene?: Uint8Array | ArrayBuffer | null,
): Promise<string> {
  report = {
    ...report,
    profileName: /[\u0400-\u04ff]/.test(report.profileName) ? report.profile : report.profileName,
    findings: report.findings.map(canonicalFinding),
    ...(report.agentResults ? { agentResults: report.agentResults.map((agent) => ({ ...agent, name: canonicalAgentName(agent) })) } : {}),
  };
  const agentResults = report.agentResults ?? [];
  const bundle = (await viewerBundle()).replace(/<\/script/gi, '<\\/script');
  const jsonReport = safeJson(report);
  const fullSignature = report.sourceSha256 ?? '';
  const displaySignature = fullSignature.length > 17 ? `${fullSignature.slice(0, 8)}…${fullSignature.slice(-7)}` : fullSignature || 'Not available';
  // Direct embedding is optional: reports normally keep the source scene separate.
  // When a caller supplies bytes, embed them only for a non-empty GLB whose hash
  // matches the analyzed source, so a stale or substituted file cannot be shown
  // as if it were the validated scene.
  const sceneBytes = scene instanceof ArrayBuffer ? new Uint8Array(scene) : scene;
  const canEmbed = sceneBytes instanceof Uint8Array
    && sceneBytes.byteLength > 0
    && report.source.toLowerCase().endsWith('.glb')
    && fullSignature.length > 0
    && createHash('sha256').update(sceneBytes).digest('hex') === fullSignature.toLowerCase();
  const embeddedScene = canEmbed
    ? Buffer.from(sceneBytes.buffer, sceneBytes.byteOffset, sceneBytes.byteLength).toString('base64')
    : null;
  const jsonScene = embeddedScene === null ? 'null' : JSON.stringify(embeddedScene);
  const embeddedNote = embeddedScene === null
    ? 'Scene data is not embedded.'
    : 'Scene data is embedded in this report.';
  const embeddedNoteKey = embeddedScene === null ? 'notEmbeddedScene' : 'embeddedScene';
  const agentSelector = agentResults.length > 1
    ? `<label class="agent-select-label"><span data-copy="agent">Agent</span><select id="agent-select">${agentResults.map((agent) => `<option value="${escapeHtml(agent.id)}">${escapeHtml(agent.name === 'Pedestrian' || agent.name === 'Vehicle' ? agent.name : `${agent.name} (${agent.type})`)}</option>`).join('')}</select></label>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>Gatekeeper report · ${escapeHtml(report.source)}</title>
  <style>
    :root{font-family:Inter,Segoe UI,Arial,sans-serif;color:#edf3f8;background:#0d1217;font-synthesis:none;font-weight:400;--muted:#9aa8b5;--line:#27313b;--panel:#141b22;--green:#35d99c;--red:#ff566b;--yellow:#ffc14d}
    *{box-sizing:border-box}html,body{width:100%;height:100%;overflow:hidden}body{margin:0;height:100vh;height:100dvh;min-height:0;background:radial-gradient(1000px 550px at 28% -15%,#21303a 0%,#0d1217 72%);display:flex;flex-direction:column}
    header{height:58px;min-height:52px;flex:0 0 auto;padding:0 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);background:#10171de8;backdrop-filter:blur(12px)}
    .brand{display:flex;align-items:center;gap:12px;font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.mark{width:28px;height:28px;border-radius:9px;background:linear-gradient(140deg,#40ebb2,#20a4c9);box-shadow:0 0 24px #3ae3b54d;position:relative}.mark:after{content:"";position:absolute;inset:7px;border:2px solid #102026;border-radius:4px;transform:rotate(45deg)}
    .head-right{display:flex;align-items:center;gap:12px;color:var(--muted);font-size:12px;min-width:0}.head-right #profile{max-width:min(36vw,420px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.language-select{appearance:auto;color-scheme:dark;width:176px;min-width:176px;max-width:100%;flex:0 0 auto}.language-control,.detail-control{display:flex;align-items:center;gap:8px;min-width:0}.language-select,.detail-select{display:flex;align-items:center;justify-content:center;position:relative;box-sizing:border-box;height:36px;min-height:36px;padding:0 16px;border:1px solid #344653;border-radius:9px;background:linear-gradient(180deg,#1b2731,#141c23);color:#edf4f8;font:inherit;font-size:11px;line-height:1.2;text-align:center;text-align-last:center;box-shadow:0 3px 12px #0002;cursor:pointer;transition:border-color .15s ease,background .15s ease,box-shadow .15s ease}.language-select:hover,.detail-select:hover{border-color:#557181;background:#202d37}.language-select:focus-visible,.detail-select:focus-visible{outline:2px solid #42ddb0;outline-offset:2px}.language-select:disabled,.detail-select:disabled{opacity:.55;cursor:wait}.language-select option,.detail-select option{text-align:center}.visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.verdict{padding:7px 11px;border:1px solid;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:.08em;flex:0 0 auto}.verdict.pass{color:var(--green);border-color:#23855f;background:#143328}.verdict.warn{color:var(--yellow);border-color:#8c6a25;background:#332913}.verdict.reject{color:#ff8391;border-color:#8a3541;background:#381c22}
    @supports (appearance:base-select){.language-select,.detail-select{appearance:base-select}.language-select::selectedcontent,.detail-select::selectedcontent{flex:0 1 auto;max-width:100%;line-height:1.2;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.language-select::picker-icon,.detail-select::picker-icon{position:absolute;top:50%;right:12px;margin:0;transform:translateY(-50%)}.language-select:open::picker-icon,.detail-select:open::picker-icon{transform:translateY(-50%) rotate(180deg)}}
    @supports (appearance:base-select) and selector(select::picker(select)){.language-select::picker(select),.detail-select::picker(select){appearance:base-select;width:max-content;min-width:0;max-width:min(80vw,360px);overflow-x:hidden;border:1px solid #354854;border-radius:10px;padding:6px;background:#172129;color:#edf4f8;box-shadow:0 16px 42px #000b;max-height:min(60vh,420px);display:grid;gap:5px}.language-select::picker(select){min-width:176px}.detail-select::picker(select){min-width:136px;max-width:min(80vw,220px)}.language-select:open::picker(select),.detail-select:open::picker(select){display:grid}.language-select option,.detail-select option{position:relative;display:grid;place-items:center;min-height:38px;padding:8px 28px;border-radius:7px;text-align:center;white-space:nowrap}.language-select option::checkmark,.detail-select option::checkmark{position:absolute;left:10px}.language-select option:hover,.detail-select option:hover{background:#253641}.language-select option:checked,.detail-select option:checked{background:#1d4a3c;color:#9cf4d0}.language-select::picker-icon,.detail-select::picker-icon{color:#8ba2b0;transition:transform .15s ease,background .15s ease}.language-select:open::picker-icon,.detail-select:open::picker-icon{transform:translateY(-50%) rotate(180deg)}}
    main{width:min(1920px,100%);margin:0 auto;padding:12px 16px;display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,380px);grid-template-rows:minmax(0,1fr);gap:12px;flex:1 1 0;min-height:0;overflow:hidden}.left{display:flex;flex-direction:column;min-width:0;min-height:0;gap:8px}.toolbar{display:flex;align-items:center;gap:7px;min-height:36px;flex:0 0 auto}.toolbar button,.file-button{border:1px solid #34414d;background:#182129;color:#e5edf4;border-radius:8px;padding:8px 10px;font:inherit;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap}.toolbar button:hover,.file-button:hover{border-color:#4e6676;background:#202d37}.toolbar button.active{border-color:#23855f;color:#7ff0c0;background:#143328}.toolbar button:disabled{opacity:.45;cursor:not-allowed}.toolbar .spacer{flex:1}.source-note{font-size:10px;color:var(--muted);max-width:210px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#scene-files{display:none}
    #canvas-host{position:relative;min-height:0;flex:1 1 0;background:#10151b;border:1px solid #2b3742;border-radius:12px;overflow:hidden;box-shadow:0 16px 60px #0006}#canvas-host.dragging{border-color:#3ed9a0;box-shadow:0 0 0 3px #3ed9a02a}#canvas-host canvas{display:block;width:100%;height:100%;outline:0}.viewer-empty{position:absolute;left:18px;bottom:18px;max-width:370px;background:#10171de8;border:1px solid #34414d;border-radius:9px;padding:10px 12px;color:#bac6d0;font-size:11px;pointer-events:none}.viewer-empty strong{display:block;color:#e8eff5;margin-bottom:3px}.detail-control{position:absolute;z-index:4;top:12px;right:12px;padding:6px 8px 6px 11px;border:1px solid #3b4c58;border-radius:11px;background:#10171de8;color:#c2d0d9;font-size:10px;backdrop-filter:blur(12px);box-shadow:0 8px 24px #0005}.detail-select{height:30px;min-height:30px;min-width:136px;max-width:min(36vw,205px)}.scene-progress{display:flex;align-items:center;gap:10px;min-height:18px;flex:0 0 auto}#scene-progress{width:150px;height:5px;accent-color:#35d99c;flex:0 0 auto}#scene-progress[hidden]{display:none}#load-status{min-height:15px;max-height:32px;flex:1 1 0;overflow:auto;color:var(--muted);font-size:10px}.scene-progress:has(#scene-progress[hidden]){min-height:0}.scene-progress:has(#scene-progress[hidden]) #load-status{min-height:0}
    .side{display:flex;flex-direction:column;min-height:0;min-width:0;background:linear-gradient(180deg,#161e26,#121920);border:1px solid #2b3742;border-radius:12px;overflow:hidden}.summary{padding:12px 13px 10px;border-bottom:1px solid var(--line);flex:0 0 auto}.summary h1{font-size:15px;margin:0 0 5px;overflow-wrap:anywhere}.summary p{font-size:11px;color:var(--muted);margin:0;overflow-wrap:anywhere}.signature-row{display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}.signature-row>[data-copy]{flex:0 0 auto;white-space:nowrap}.signature-row #signature{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:10px ui-monospace,SFMono-Regular,Consolas,monospace;color:#94a7b5}.copy-signature{flex:0 0 auto;width:24px;height:24px;display:grid;place-items:center;padding:0;border:1px solid #354854;border-radius:6px;background:#18232b;color:#b7c8d3;cursor:pointer}.copy-signature svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.copy-signature:hover,.copy-signature.copied{border-color:#288a68;color:#81ecc0;background:#143328}.copy-signature:disabled{opacity:.5;cursor:not-allowed}.metric-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}.metric{border:1px solid #293641;background:#10171d;border-radius:8px;padding:7px 8px}.metric b{display:block;font-size:14px;margin-bottom:3px}.metric span{color:var(--muted);font-size:10px}.section-title{padding:9px 12px 6px;color:#8fa0ae;font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;flex:0 0 auto}
    #findings{overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;min-height:0;flex:1 1 0;padding:0 8px 7px}.finding-row{width:100%;text-align:left;display:flex;flex-direction:column;gap:3px;padding:7px;margin:2px 0;border-radius:8px;border:1px solid transparent;background:transparent;color:#e9f0f5;cursor:pointer}.finding-row:hover,.finding-row.selected{background:#202a33;border-color:#364652}.finding-row strong{font-size:11px}.finding-row span{font-size:11px;line-height:1.35;color:#b8c3cc}.finding-row small{font-size:10px;color:var(--muted)}.finding-row.error strong{color:#ff7787}.finding-row.warn strong{color:#ffd06d}.finding-row.info strong{color:#72d5ff}.empty-findings{padding:12px;color:#aab8c3;font-size:11px}#details{padding:8px 12px;border-top:1px solid var(--line);background:#10171d;min-height:42px;max-height:22vh;overflow:auto;flex:0 0 auto}#details h3{font-size:12px;margin:0 0 6px;color:#f1f5f8}#details p{font-size:11px;line-height:1.4;color:#bdc8d1;margin:4px 0}.hint{color:#8dbea9!important}.measurement{font-size:10px;color:#8999a7;margin-top:7px}
    #telemetry{padding:8px 16px;min-height:38px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;gap:20px;border-top:1px solid var(--line);background:#10171d;color:#b8c4cd;font-size:10px;overflow:hidden;white-space:nowrap}#telemetry b{color:#edf3f8;margin-right:4px}footer{padding:6px 12px 8px;flex:0 0 auto;text-align:center;color:#788894;font-size:10px;letter-spacing:.015em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    @media(max-width:1050px){main{grid-template-columns:minmax(0,1fr) minmax(290px,34vw)}}@media(max-width:800px){header{height:54px;min-height:50px;padding:0 10px}.brand{font-size:11px;gap:8px}.mark{width:24px;height:24px}.head-right{gap:7px}.head-right #profile{display:none}main{padding:8px;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,42dvh) minmax(0,1fr);gap:8px}.left{gap:5px}.toolbar{flex-wrap:wrap;overflow:auto;max-height:64px}.toolbar .spacer,.source-note{display:none}#canvas-host{min-height:0}.side{max-height:none}#details{max-height:17vh}#telemetry,footer{display:none}.detail-select{min-width:124px}}@media(max-width:480px){.brand>span:last-child{display:none}.head-right{gap:5px}.brand{font-size:10px}.language-select{width:136px;min-width:136px;max-width:136px}.detail-control{top:7px;right:7px;gap:4px;padding:4px 5px 4px 7px}.detail-select{max-width:140px;min-width:116px;height:28px;min-height:28px}.scene-progress{gap:6px}#scene-progress{width:74px}.verdict{padding:6px 8px;font-size:9px}.toolbar button,.file-button{padding:7px;font-size:10px}.metric-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.summary{padding:9px}.summary p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#details{min-height:42px;max-height:13vh}.metric{padding:6px}.finding-row{padding:7px}.finding-row span{font-size:9px}}@media(max-height:720px){header{height:50px;min-height:48px}.summary{padding:9px 11px 8px}.metric-grid{margin-top:7px}.metric{padding:6px}.section-title{padding:7px 11px 4px}#details{min-height:42px;max-height:18vh}#telemetry{min-height:32px;padding:5px 10px}footer{display:none}}
  </style>
  <style>
    header{background:#10171df5;backdrop-filter:none}
    .canvas-tools{position:absolute;z-index:4;top:12px;right:12px;display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #3b4c58;border-radius:11px;background:#10171df8;box-shadow:0 8px 24px #0005}
    .detail-control{position:static;z-index:auto;top:auto;right:auto;padding:0;border:0;border-radius:0;background:transparent;color:#c2d0d9;font-size:10px;box-shadow:none;backdrop-filter:none}
    .detail-select{min-height:30px;max-width:min(36vw,205px)}.fit-scene{min-height:30px;padding:0 10px;border:1px solid #344653;border-radius:8px;background:#1b2731;color:#edf4f8;font:inherit;font-size:10px;font-weight:600;text-align:left;white-space:nowrap;cursor:pointer}.fit-scene:hover{border-color:#557181;background:#202d37}.fit-scene:focus-visible{outline:2px solid #42ddb0;outline-offset:2px}#load-status.integrity-warning{color:#ffd06d}
    @media(max-width:800px){.canvas-tools{top:7px;right:7px;gap:5px;padding:4px}.fit-scene{min-height:28px;padding:0 7px}.detail-select{max-width:140px;min-width:124px;height:28px;min-height:28px}}@media(max-width:480px){.canvas-tools{top:5px;right:5px;gap:4px}.fit-scene{font-size:9px;padding:0 5px}.detail-select{max-width:120px;min-width:116px;height:28px}}
  </style>
  <style>
    .viewer-empty{position:absolute;z-index:5;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 36px));max-width:460px;padding:22px 24px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;background:#10171df2;border:1px solid #40505e;border-radius:14px;box-shadow:0 18px 60px #0009;color:#bac6d0;font-size:13px;line-height:1.5;pointer-events:auto}
    .viewer-empty strong{color:#f1f5f8;font-size:17px}.viewer-empty button{border:1px solid #2d9c76;background:#123528;color:#dffff2;border-radius:9px;padding:10px 16px;font:inherit;font-weight:700;cursor:pointer}.viewer-empty button:hover{background:#174633;border-color:#4edca5}
  </style>
</head>
<body>
  <header>
    <div class="brand"><span class="mark"></span><span>3D Game-Ready Gatekeeper</span></div>
    <div class="head-right"><span id="profile"></span><label class="language-control"><span class="visually-hidden" data-copy="language">Interface language</span><select id="language-select" class="language-select" aria-label="Interface language">${UI_LANGUAGES.map(({ code, label }) => `<option value="${code}">${escapeHtml(label)}</option>`).join('')}</select></label><span class="verdict ${report.verdict.toLowerCase()}" id="verdict">${report.verdict}</span></div>
  </header>
  <main>
    <section class="left">
      <div class="toolbar">
        <button id="toggle-xray" class="active" type="button" data-copy="xrayOn">X-Ray On</button>
        <button id="export-png" type="button" data-copy="exportPng">Export X-Ray Card (PNG)</button>
        <button id="record-webm" type="button" data-copy="recordWebm">Record 5s Orbit/Probe (WebM)</button>
        <button id="fit-slot" type="button" data-copy="fitSlot" ${report.assetType === 'prop' ? 'disabled' : ''}>Fit Slot Box</button>
        <button id="fit-scene" class="fit-scene" type="button" data-copy="fitScene">Fit scene</button>
        <button id="download-report" type="button" data-copy="downloadReport">Download ZIP</button>
        ${agentSelector}
        <span class="spacer"></span>
        <label class="file-button" for="scene-files" data-copy="loadScene">Load scene</label>
        <input id="scene-files" type="file" multiple accept=".glb,.gltf,.bin,.png,.jpg,.jpeg,.webp">
        <span class="source-note" id="source-note" data-copy="${embeddedNoteKey}">${escapeHtml(embeddedNote)}</span>
      </div>
      <div id="canvas-host">
        <div class="canvas-tools"><label class="detail-control"><span data-copy="renderDetail">Scene detail</span><select id="scene-detail" class="detail-select" aria-label="Scene detail" disabled><option value="geometry" data-copy="detailGeometry">Geometry only</option><option value="baseColor" data-copy="detailBaseColor">Base color</option><option value="full" data-copy="detailFullMaterials">Full materials</option></select></label></div>
        <div class="viewer-empty"><strong data-copy="sceneViewer">Scene viewer</strong><span data-copy="noEmbedded">${escapeHtml(UI_COPY.en.noEmbedded ?? 'Choose or drop the source scene.')}</span><button id="choose-scene" type="button" data-copy="loadScene">Load scene</button></div>
      </div>
      <div class="scene-progress"><progress id="scene-progress" max="100" value="0" hidden></progress><div id="load-status" aria-live="polite"></div></div>
    </section>
    <aside class="side">
      <div class="summary">
        <h1 id="source-name">${escapeHtml(report.source)}</h1>
        <p class="signature-row"><span data-copy="localValidation">Local validation · SHA-256</span> <code id="signature" title="${escapeHtml(fullSignature)}">${escapeHtml(displaySignature)}</code><button id="copy-signature" class="copy-signature" type="button" aria-label="Copy SHA-256" title="Copy SHA-256" ${fullSignature ? '' : 'disabled'}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 5.5V3h8v8h-2.5"/><path d="M2.5 5.5h8v8h-8z"/></svg></button></p>
        <div class="metric-grid">
          <div class="metric"><b>${report.metrics?.triangles.toLocaleString() ?? '—'}</b><span data-copy="triangles">Triangles</span></div>
          <div class="metric"><b>${report.metrics?.drawCalls ?? '—'}</b><span data-copy="drawCalls">Draw calls</span></div>
          <div class="metric"><b>${report.metrics?.estimatedVramMB.toFixed(2) ?? '—'} MB</b><span data-copy="estimatedVram">Estimated VRAM</span></div>
          <div class="metric"><b id="metric-walkable">${report.metrics?.walkableAreaPercent?.toFixed(1) ?? '—'}%</b><span data-copy="connectedArea">Connected navmesh</span></div>
          <div class="metric"><b id="metric-holes">${report.metrics?.floorHoleCount ?? '—'}</b><span data-copy="floorOpenings">Floor openings</span></div>
          <div class="metric"><b id="metric-polygons">${report.metrics?.navmeshPolygons?.toLocaleString() ?? '—'}</b><span data-copy="navmeshPolygons">Navmesh polygons</span></div>
        </div>
      </div>
      <div class="section-title"><span data-copy="findings">Findings</span> · ${report.findings.length}</div>
      <div id="findings"></div>
      <div id="details"><p data-copy="selectFinding">Select a finding to inspect its location and suggested fix.</p></div>
    </aside>
  </main>
  <div id="telemetry"></div>
  <footer><span data-copy="verifiedBy">Verified locally by Gatekeeper v0.1</span> · <span data-copy="profileLabel">Profile</span>: ${escapeHtml(report.profileName)} · <span data-copy="noUpload">0 bytes uploaded</span></footer>
  <script id="walkcheck-report-data">window.walkcheckReport=${jsonReport};window.walkcheckScene=${jsonScene};window.walkcheckEmbeddedScene=null;</script>
  <script>${bundle}</script>
</body>
</html>`;
}
