import { createHash } from 'node:crypto';
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import type { AnalysisReport } from './types.js';
import { canonicalAgentName, canonicalFinding } from './report-copy.js';
import { UI_COPY, UI_LANGUAGES } from './ui-locales.js';
import { WALKCHECK_LOGO_SVG } from './brand-logo.js';

const WALKCHECK_LOGO_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(WALKCHECK_LOGO_SVG).toString('base64')}`;

const REPORT_THEME_CSS = `
  :root{font-family:"Inter Tight",Inter,"Segoe UI",Arial,sans-serif;color:#f0f3f5;background:#0b0d10;font-synthesis:none;font-weight:400;--muted:#9daab3;--line:#39434c;--panel:#11161b;--green:#22c98a;--red:#ff4d4d;--yellow:#f5b700;--cyan:#45c8e8;--blue:#2370e8}
  *{box-sizing:border-box;border-radius:0!important}
  html,body{width:100%;height:100%;overflow:hidden;background-color:#0b0d10}
  body{margin:0;height:100vh;height:100dvh;min-height:0;display:flex;flex-direction:column;background-image:linear-gradient(#ffffff08 1px,transparent 1px),linear-gradient(90deg,#ffffff08 1px,transparent 1px);background-size:32px 32px}
  header{height:62px;min-height:56px;flex:0 0 auto;padding:0 22px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #39434c;background:#0b0d10f5;backdrop-filter:none}
  .brand{display:flex;align-items:center;gap:10px;color:#f0f3f5;font:800 12px/1 "SFMono-Regular",Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;text-decoration:none}.brand-logo{width:32px;height:32px;display:block;flex:0 0 auto;object-fit:contain}.brand-kind{margin-left:8px;color:#91a1ac;font-size:10px;font-style:normal;font-weight:500;letter-spacing:.06em}
  .head-right{display:flex;align-items:center;gap:12px;color:#aab5bc;font-size:12px;min-width:0}.head-right #profile{max-width:min(36vw,420px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  select.language-select{appearance:none;color-scheme:dark;width:176px;min-width:176px;max-width:100%;flex:0 0 auto}
  .language-control,.detail-control{display:flex;align-items:center;gap:8px;min-width:0;position:relative}
  select.language-select,select.detail-select{appearance:none;display:flex;align-items:center;justify-content:center;position:relative;height:36px;min-height:36px;padding:0 32px 0 16px;border:1px solid #46515a;background:#11161b;color:#f0f3f5;font:11px "SFMono-Regular",Consolas,monospace;line-height:1.2;text-align:center;text-align-last:center;box-shadow:none;cursor:pointer;transition:border-color .15s,background .15s}
  select.language-select:hover,select.detail-select:hover{border-color:#45c8e8;background:#151d23}select.language-select:focus-visible,select.detail-select:focus-visible{outline:2px solid #45c8e8;outline-offset:2px}select.language-select:disabled,select.detail-select:disabled{opacity:.55;cursor:wait}select.language-select option,select.detail-select option{text-align:center}
  .visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
  .verdict{padding:7px 10px;border:1px solid; font:700 10px/1 "SFMono-Regular",Consolas,monospace;letter-spacing:.08em;flex:0 0 auto}.verdict.pass{color:#22c98a;border-color:#22c98a;background:#0d211b}.verdict.warn{color:#f5b700;border-color:#f5b700;background:#211b0b}.verdict.reject{color:#ff4d4d;border-color:#ff4d4d;background:#230e10}
  main{width:min(1920px,100%);margin:0 auto;padding:12px 16px;display:grid;grid-template-columns:minmax(0,1fr) minmax(360px,460px);grid-template-rows:minmax(0,1fr);gap:12px;flex:1 1 0;min-height:0;overflow:hidden}
  .left{display:flex;flex-direction:column;min-width:0;min-height:0;gap:8px}.toolbar{display:flex;flex-flow:row nowrap;align-items:center;gap:8px;width:100%;min-width:0;max-width:100%;min-height:38px;flex:0 0 auto;overflow:visible}.toolbar .spacer{display:none}
  .toolbar button,.file-button,.fit-scene{flex:0 0 auto;min-height:36px;padding:8px 11px;border:1px solid #46515a;background:#11161b;color:#d3dade;font:600 10px/1.2 "SFMono-Regular",Consolas,monospace;letter-spacing:.025em;cursor:pointer;white-space:nowrap}
  .toolbar button:hover,.file-button:hover,.fit-scene:hover{border-color:#45c8e8;background:#151d23;color:#fff}.toolbar button.active{border-color:#22c98a;background:#0d211b;color:#22c98a}.toolbar button:disabled{opacity:.45;cursor:not-allowed}.toolbar button:focus-visible,.file-button:focus-visible,.fit-scene:focus-visible,.copy-signature:focus-visible,.finding-row:focus-visible{outline:2px solid #45c8e8;outline-offset:2px}.action-menu{position:relative;z-index:8;flex:0 0 auto}.action-menu>summary{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:36px;padding:8px 11px;border:1px solid #46515a;background:#11161b;color:#d3dade;font:600 10px/1.2 "SFMono-Regular",Consolas,monospace;letter-spacing:.025em;cursor:pointer;list-style:none;white-space:nowrap}.action-menu>summary::-webkit-details-marker{display:none}.action-menu>summary::after{content:"▾";color:#45c8e8}.action-menu[open]>summary{border-color:#45c8e8;background:#151d23;color:#fff}.action-menu[open]>summary::after{content:"▴"}.action-menu>summary:focus-visible{outline:2px solid #45c8e8;outline-offset:2px}.action-menu-list{position:absolute;top:calc(100% + 6px);left:0;z-index:30;width:min(264px,calc(100vw - 32px));display:flex;flex-direction:column;gap:4px;padding:6px;border:1px solid #46515a;background:#0b0d10;box-shadow:0 12px 28px #000b}.action-menu-list button{width:100%;min-height:34px;padding:8px 10px;text-align:left}.agent-select-label{display:flex;flex:0 0 auto;align-items:center;gap:8px;min-width:0;color:#aab5bc;font:10px "SFMono-Regular",Consolas,monospace;white-space:nowrap}.agent-select-label>select,.agent-select-label>.ts-wrapper{width:156px;min-width:126px;max-width:180px}.source-note{flex:0 1 170px;min-width:0;max-width:210px;color:#9daab3;font-size:10px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#scene-files{display:none}
  #canvas-host{position:relative;min-height:0;flex:1 1 0;overflow:hidden;border:1px solid #39434c;background-color:#0b0d10;background-image:linear-gradient(#ffffff0b 1px,transparent 1px),linear-gradient(90deg,#ffffff0b 1px,transparent 1px);background-size:32px 32px;box-shadow:none}#canvas-host.dragging{border-color:#45c8e8;box-shadow:0 0 0 1px #45c8e8}#canvas-host canvas{display:block;width:100%;height:100%;outline:0}
  .canvas-tools{position:absolute;z-index:4;top:12px;right:12px;display:flex;align-items:center;gap:8px;padding:6px;border:1px solid #39434c;background:#0b0d10ed;box-shadow:none}.detail-control{position:static;z-index:auto;padding:0;border:0;background:transparent;color:#aab5bc;font:10px "SFMono-Regular",Consolas,monospace;letter-spacing:.04em;box-shadow:none;backdrop-filter:none}select.detail-select{height:30px;min-height:30px;min-width:150px;max-width:min(36vw,205px)}.fit-scene{min-height:30px;padding:0 10px}
  .viewer-empty{position:absolute;z-index:5;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 36px));max-width:460px;padding:22px 24px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;background:#0b0d10ed;border:1px solid #46515a;color:#b5c0c7;font-size:13px;line-height:1.5;pointer-events:auto}.viewer-empty strong{color:#f0f3f5;font:700 17px "SFMono-Regular",Consolas,monospace}.viewer-empty button{border:1px solid #22c98a;background:#0d211b;color:#22c98a;padding:10px 16px;font:700 11px "SFMono-Regular",Consolas,monospace;cursor:pointer}.viewer-empty button:hover{background:#122c23;border-color:#45c8e8} .scene-progress{display:flex;align-items:center;gap:10px;min-height:18px;flex:0 0 auto}#scene-progress{width:150px;height:5px;accent-color:#22c98a;flex:0 0 auto}#scene-progress[hidden]{display:none}#load-status{min-height:15px;max-height:32px;flex:1 1 0;overflow:auto;color:#9daab3;font-size:11px}.scene-progress:has(#scene-progress[hidden]){min-height:0}.scene-progress:has(#scene-progress[hidden]) #load-status{min-height:0}#load-status.integrity-warning{color:#f5b700}
  .side{display:flex;flex-direction:column;min-height:0;min-width:0;overflow:hidden;border:1px solid #39434c;background:#0b0d10}.summary{flex:0 1 auto;min-height:0;padding:15px 16px 13px;border-bottom:1px solid #39434c}.summary h1{margin:0 0 8px;color:#f0f3f5;font-size:clamp(20px,1.65vw,27px);font-weight:650;line-height:1.08;letter-spacing:-.045em;overflow-wrap:anywhere}.summary p{margin:0;color:#aab5bc;font-size:12px;line-height:1.45;overflow-wrap:anywhere}.signature-row{display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}.signature-row>[data-copy]{flex:0 0 auto;white-space:nowrap}.signature-row #signature{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#aab5bc;font:10px ui-monospace,SFMono-Regular,Consolas,monospace}
  .copy-signature{width:30px;height:30px;flex:0 0 auto;display:grid;place-items:center;padding:0;border:1px solid #46515a;background:#11161b;color:#45c8e8;cursor:pointer}.copy-signature svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.copy-signature:hover,.copy-signature.copied{border-color:#22c98a;background:#0d211b;color:#22c98a}.copy-signature:disabled{opacity:.5;cursor:not-allowed}
  .metric-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,112px),1fr));gap:5px;margin-top:10px;max-height:min(30vh,280px);overflow:auto;align-content:start;scrollbar-color:#46515a #0b0d10}.metric{min-width:0;min-height:56px;display:flex;flex-direction:column;justify-content:center;padding:7px 8px;border:1px solid #303a42;background:#11161b}.metric b{display:block;margin-bottom:4px;color:#f0f3f5;font:700 20px/1.1 "SFMono-Regular",Consolas,monospace;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.metric span{color:#aab5bc;font-size:11px;line-height:1.3;overflow-wrap:anywhere}
  .section-title{flex:0 0 auto;padding:11px 16px 8px;border-top:1px solid #39434c;color:#91a1ac;font:700 10px "SFMono-Regular",Consolas,monospace;letter-spacing:.12em}
  #findings{flex:1 1 0;min-height:0;padding:0 10px 10px;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;scrollbar-color:#46515a #0b0d10}.finding-row{position:relative;width:100%;display:flex;flex-direction:column;gap:4px;margin:3px 0;padding:8px 10px;border:1px solid #202a31;background:#0e1216;color:#e9f0f5;text-align:left;cursor:pointer}.finding-row:hover,.finding-row.selected{border-color:#45c8e8;background:#111b22}.finding-row strong{font:700 12px/1.3 "SFMono-Regular",Consolas,monospace;overflow-wrap:anywhere}.finding-row span{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.finding-row small{color:#91a1ac;font:9px "SFMono-Regular",Consolas,monospace}.finding-row.error strong{color:#ff6262}.finding-row.warn strong{color:#f5b700}.finding-row.info strong{color:#45c8e8}.empty-findings{padding:12px;color:#b5c0c7;font-size:13px}
  #details{flex:0 1 auto;min-height:54px;max-height:none;padding:10px 13px;overflow:auto;border-top:1px solid #39434c;border-left:2px solid #45c8e8;background:#101419;scrollbar-color:#46515a #101419}#details:has(h3){flex:0 1 auto;min-height:128px;max-height:36vh}#details:has(h3)::before{display:block;margin-bottom:8px;color:#45c8e8;content:"FINDING DETAIL / NEXT ACTION";font:700 9px "SFMono-Regular",Consolas,monospace;letter-spacing:.1em}#details h3{margin:0 0 8px;color:#f0f3f5;font:700 15px/1.3 "SFMono-Regular",Consolas,monospace}#details p{margin:4px 0;color:#c3ccd1;font-size:13px;line-height:1.5}#details .hint{color:#22c98a!important}#details .measurement{margin-top:7px;color:#91a1ac;font:11px/1.4 "SFMono-Regular",Consolas,monospace}
  #telemetry{min-height:42px;max-height:14vh;flex:0 0 auto;display:flex;flex-wrap:wrap;align-content:center;align-items:center;justify-content:flex-start;gap:5px 18px;padding:7px 18px;overflow:auto;border-top:1px solid #39434c;background:#0b0d10;color:#b5c0c7;font-size:11px;white-space:normal;scrollbar-color:#46515a #0b0d10}#telemetry>span{min-width:0;max-width:100%;overflow-wrap:anywhere}#telemetry b{margin-right:4px;color:#f0f3f5}footer{flex:0 0 auto;padding:7px 12px;color:#91a1ac;font:10px "SFMono-Regular",Consolas,monospace;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  @media(max-width:1500px){main{grid-template-columns:minmax(0,1fr) minmax(340px,38vw)}.toolbar{flex-wrap:nowrap;overflow:visible;max-height:none}.source-note{display:none}}
  @media(min-width:801px) and (max-width:1600px){.metric{min-height:58px;padding:7px}.metric b{font-size:17px}.metric span{font-size:10px}}
  @media(max-height:720px) and (min-width:801px){.summary{padding:10px 12px 9px}.summary h1{font-size:21px}.metric-grid{margin-top:8px}.metric{min-height:50px;padding:5px 7px}.metric b{font-size:16px}#findings{min-height:104px}#details:has(h3){min-height:96px;max-height:22vh;flex-basis:22vh}}
  @media(max-width:1050px){.head-right{gap:7px}main{grid-template-columns:minmax(0,1fr) minmax(320px,38vw)}}
  @media(max-width:800px){html,body{height:auto;overflow-x:hidden;overflow-y:auto}body{height:auto;min-height:100dvh}header{height:56px;min-height:52px;padding:0 12px}.brand{font-size:10px;gap:8px}.brand-logo{width:26px;height:26px}.brand-kind{display:none}.head-right{gap:7px}.head-right #profile{display:none}main{flex:0 0 auto;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(320px,44dvh) auto;padding:8px;gap:8px;min-height:0;overflow:visible}.left{min-height:320px;gap:5px}.toolbar{flex-wrap:wrap;overflow:visible;max-height:none;align-content:center;row-gap:5px}.toolbar button,.file-button,.action-menu>summary{min-height:32px}.toolbar .source-note{display:none}.agent-select-label{gap:5px}.agent-select-label>select,.agent-select-label>.ts-wrapper{width:136px;min-width:118px}.canvas-tools{top:7px;right:7px;gap:5px;padding:4px}.fit-scene{min-height:28px;padding:0 7px}select.detail-select{max-width:140px;min-width:124px;height:28px;min-height:28px}.side{height:auto;min-height:0;max-height:none}.metric-grid{max-height:none;overflow:visible}.metric{min-height:50px;padding:5px 6px}.metric b{font-size:17px}#findings{flex:0 1 auto;min-height:72px;max-height:min(34vh,300px)}#details,#details:has(h3){flex:0 0 auto;min-height:0;max-height:none;overflow:visible}#details p{font-size:12px}#telemetry,footer{display:none}}
  @media(max-width:480px){header{padding:0 8px}.head-right{gap:5px}.head-right #profile{display:none}select.language-select{width:128px;min-width:128px;max-width:128px}.canvas-tools{top:5px;right:5px;gap:4px}.fit-scene{font-size:9px;padding:0 5px}select.detail-select{max-width:120px;min-width:116px;height:28px}.scene-progress{gap:6px}#scene-progress{width:74px}.verdict{padding:6px 8px;font-size:9px}main{grid-template-rows:minmax(300px,40dvh) auto}.left{min-height:300px}.toolbar button,.file-button,.action-menu>summary{padding:7px 8px;font-size:9px}.agent-select-label>span{display:none}.metric-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,108px),1fr));gap:4px}.metric{min-height:46px;padding:5px}.metric b{font-size:15px}.metric span{font-size:9px}.summary{padding:10px}.summary h1{font-size:19px}.summary p{font-size:10px}#findings{max-height:min(32vh,260px)}#details,#details:has(h3){padding:9px}#details h3{font-size:13px}#details p{font-size:11px}.finding-row{padding:8px}.finding-row strong{font-size:10px}}
`;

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
    loader: { '.css': 'text' },
  });
  const output = result.outputFiles[0];
  if (!output) throw new Error('Failed to build the embedded Three.js viewer.');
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
  <title>Walkcheck report · ${escapeHtml(report.source)}</title>
  <link rel="icon" type="image/svg+xml" href="${WALKCHECK_LOGO_DATA_URI}">
  <style>
    :root{font-family:Inter,Segoe UI,Arial,sans-serif;color:#edf3f8;background:#0d1217;font-synthesis:none;font-weight:400;--muted:#9aa8b5;--line:#27313b;--panel:#141b22;--green:#35d99c;--red:#ff566b;--yellow:#ffc14d}
    *{box-sizing:border-box}html,body{width:100%;height:100%;overflow:hidden}body{margin:0;height:100vh;height:100dvh;min-height:0;background:radial-gradient(1000px 550px at 28% -15%,#21303a 0%,#0d1217 72%);display:flex;flex-direction:column}
    header{height:58px;min-height:52px;flex:0 0 auto;padding:0 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);background:#10171de8;backdrop-filter:blur(12px)}
    .brand{display:flex;align-items:center;gap:12px;font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.brand-logo{width:34px;height:34px;display:block;flex:0 0 auto;object-fit:contain}
    .head-right{display:flex;align-items:center;gap:12px;color:var(--muted);font-size:12px;min-width:0}.head-right #profile{max-width:min(36vw,420px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}select.language-select{appearance:none;color-scheme:dark;width:176px;min-width:176px;max-width:100%;flex:0 0 auto}.language-control,.detail-control{display:flex;align-items:center;gap:8px;min-width:0;position:relative}select.language-select,select.detail-select{appearance:none;display:flex;align-items:center;justify-content:center;position:relative;box-sizing:border-box;height:36px;min-height:36px;padding:0 32px 0 16px;border:1px solid #344653;border-radius:9px;background:linear-gradient(180deg,#1b2731,#141c23);color:#edf4f8;font:inherit;font-size:11px;line-height:1.2;text-align:center;text-align-last:center;box-shadow:0 3px 12px #0002;cursor:pointer;transition:border-color .15s ease,background .15s ease,box-shadow .15s ease}select.language-select:hover,select.detail-select:hover{border-color:#557181;background:#202d37}select.language-select:focus-visible,select.detail-select:focus-visible{outline:2px solid #42ddb0;outline-offset:2px}select.language-select:disabled,select.detail-select:disabled{opacity:.55;cursor:wait}select.language-select option,select.detail-select option{text-align:center}.visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.verdict{padding:7px 11px;border:1px solid;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:.08em;flex:0 0 auto}.verdict.pass{color:var(--green);border-color:#23855f;background:#143328}.verdict.warn{color:var(--yellow);border-color:#8c6a25;background:#332913}.verdict.reject{color:#ff8391;border-color:#8a3541;background:#381c22}
    main{width:min(1920px,100%);margin:0 auto;padding:12px 16px;display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,380px);grid-template-rows:minmax(0,1fr);gap:12px;flex:1 1 0;min-height:0;overflow:hidden}.left{display:flex;flex-direction:column;min-width:0;min-height:0;gap:8px}.toolbar{display:flex;align-items:center;gap:7px;min-height:36px;flex:0 0 auto}.toolbar button,.file-button{border:1px solid #34414d;background:#182129;color:#e5edf4;border-radius:8px;padding:8px 10px;font:inherit;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap}.toolbar button:hover,.file-button:hover{border-color:#4e6676;background:#202d37}.toolbar button.active{border-color:#23855f;color:#7ff0c0;background:#143328}.toolbar button:disabled{opacity:.45;cursor:not-allowed}.toolbar .spacer{flex:1}.source-note{font-size:10px;color:var(--muted);max-width:210px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#scene-files{display:none}
    #canvas-host{position:relative;min-height:0;flex:1 1 0;background:#10151b;border:1px solid #2b3742;border-radius:12px;overflow:hidden;box-shadow:0 16px 60px #0006}#canvas-host.dragging{border-color:#3ed9a0;box-shadow:0 0 0 3px #3ed9a02a}#canvas-host canvas{display:block;width:100%;height:100%;outline:0}.viewer-empty{position:absolute;left:18px;bottom:18px;max-width:370px;background:#10171de8;border:1px solid #34414d;border-radius:9px;padding:10px 12px;color:#bac6d0;font-size:11px;pointer-events:none}.viewer-empty strong{display:block;color:#e8eff5;margin-bottom:3px}.detail-control{position:absolute;z-index:4;top:12px;right:12px;padding:6px 8px 6px 11px;border:1px solid #3b4c58;border-radius:11px;background:#10171de8;color:#c2d0d9;font-size:10px;backdrop-filter:blur(12px);box-shadow:0 8px 24px #0005}select.detail-select{height:30px;min-height:30px;min-width:136px;max-width:min(36vw,205px)}.scene-progress{display:flex;align-items:center;gap:10px;min-height:18px;flex:0 0 auto}#scene-progress{width:150px;height:5px;accent-color:#35d99c;flex:0 0 auto}#scene-progress[hidden]{display:none}#load-status{min-height:15px;max-height:32px;flex:1 1 0;overflow:auto;color:var(--muted);font-size:10px}.scene-progress:has(#scene-progress[hidden]){min-height:0}.scene-progress:has(#scene-progress[hidden]) #load-status{min-height:0}
    .side{display:flex;flex-direction:column;min-height:0;min-width:0;background:linear-gradient(180deg,#161e26,#121920);border:1px solid #2b3742;border-radius:12px;overflow:hidden}.summary{padding:12px 13px 10px;border-bottom:1px solid var(--line);flex:0 0 auto}.summary h1{font-size:15px;margin:0 0 5px;overflow-wrap:anywhere}.summary p{font-size:11px;color:var(--muted);margin:0;overflow-wrap:anywhere}.signature-row{display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}.signature-row>[data-copy]{flex:0 0 auto;white-space:nowrap}.signature-row #signature{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:10px ui-monospace,SFMono-Regular,Consolas,monospace;color:#94a7b5}.copy-signature{flex:0 0 auto;width:24px;height:24px;display:grid;place-items:center;padding:0;border:1px solid #354854;border-radius:6px;background:#18232b;color:#b7c8d3;cursor:pointer}.copy-signature svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.copy-signature:hover,.copy-signature.copied{border-color:#288a68;color:#81ecc0;background:#143328}.copy-signature:disabled{opacity:.5;cursor:not-allowed}.metric-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}.metric{border:1px solid #293641;background:#10171d;border-radius:8px;padding:7px 8px}.metric b{display:block;font-size:14px;margin-bottom:3px}.metric span{color:var(--muted);font-size:10px}.section-title{padding:9px 12px 6px;color:#8fa0ae;font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;flex:0 0 auto}
  #findings{overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;min-height:132px;flex:1 1 0;padding:0 8px 7px}.finding-row{width:100%;text-align:left;display:flex;flex-direction:column;gap:3px;padding:7px;margin:2px 0;border-radius:8px;border:1px solid transparent;background:transparent;color:#e9f0f5;cursor:pointer}.finding-row:hover,.finding-row.selected{background:#202a33;border-color:#364652}.finding-row strong{font-size:11px}.finding-row span{font-size:11px;line-height:1.35;color:#b8c3cc}.finding-row small{font-size:10px;color:var(--muted)}.finding-row.error strong{color:#ff7787}.finding-row.warn strong{color:#ffd06d}.finding-row.info strong{color:#72d5ff}.empty-findings{padding:12px;color:#aab8c3;font-size:11px}#details{padding:8px 12px;border-top:1px solid var(--line);background:#10171d;min-height:54px;max-height:24vh;overflow:auto;flex:0 1 24vh}#details:has(h3){min-height:112px;max-height:24vh;flex:0 1 24vh}#details h3{font-size:12px;margin:0 0 6px;color:#f1f5f8}#details p{font-size:11px;line-height:1.4;color:#bdc8d1;margin:4px 0}.hint{color:#8dbea9!important}.measurement{font-size:10px;color:#8999a7;margin-top:7px}
    #telemetry{padding:8px 16px;min-height:38px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;gap:20px;border-top:1px solid var(--line);background:#10171d;color:#b8c4cd;font-size:10px;overflow:hidden;white-space:nowrap}#telemetry b{color:#edf3f8;margin-right:4px}footer{padding:6px 12px 8px;flex:0 0 auto;text-align:center;color:#788894;font-size:10px;letter-spacing:.015em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    @media(max-width:1050px){main{grid-template-columns:minmax(0,1fr) minmax(290px,34vw)}}@media(max-width:800px){header{height:54px;min-height:50px;padding:0 10px}.brand{font-size:11px;gap:8px}.brand-logo{width:26px;height:26px}.head-right{gap:7px}.head-right #profile{display:none}main{padding:8px;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,42dvh) minmax(0,1fr);gap:8px}.left{gap:5px}.toolbar{flex-wrap:wrap;overflow:auto;max-height:64px}.toolbar .spacer,.source-note{display:none}#canvas-host{min-height:0}.side{max-height:none}#details{max-height:17vh}#telemetry,footer{display:none}select.detail-select{min-width:124px}}@media(max-width:480px){.brand>span:last-child{display:none}.head-right{gap:5px}.brand{font-size:10px}select.language-select{width:136px;min-width:136px;max-width:136px}.detail-control{top:7px;right:7px;gap:4px;padding:4px 5px 4px 7px}select.detail-select{max-width:140px;min-width:116px;height:28px;min-height:28px}.scene-progress{gap:6px}#scene-progress{width:74px}.verdict{padding:6px 8px;font-size:9px}.toolbar button,.file-button{padding:7px;font-size:10px}.metric-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.summary{padding:9px}.summary p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#details{min-height:42px;max-height:13vh}.metric{padding:6px}.finding-row{padding:7px}.finding-row span{font-size:9px}}@media(max-height:720px){header{height:50px;min-height:48px}.summary{padding:9px 11px 8px}.metric-grid{margin-top:7px}.metric{padding:6px}.section-title{padding:7px 11px 4px}#details{min-height:42px;max-height:18vh}#telemetry{min-height:32px;padding:5px 10px}footer{display:none}}
  </style>
  <style>
    header{background:#10171df5;backdrop-filter:none}
    .canvas-tools{position:absolute;z-index:4;top:12px;right:12px;display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #3b4c58;border-radius:11px;background:#10171df8;box-shadow:0 8px 24px #0005}
    .detail-control{position:static;z-index:auto;top:auto;right:auto;padding:0;border:0;border-radius:0;background:transparent;color:#c2d0d9;font-size:10px;box-shadow:none;backdrop-filter:none}
    select.detail-select{min-height:30px;max-width:min(36vw,205px)}.fit-scene{min-height:30px;padding:0 10px;border:1px solid #344653;border-radius:8px;background:#1b2731;color:#edf4f8;font:inherit;font-size:10px;font-weight:600;text-align:left;white-space:nowrap;cursor:pointer}.fit-scene:hover{border-color:#557181;background:#202d37}.fit-scene:focus-visible{outline:2px solid #42ddb0;outline-offset:2px}#load-status.integrity-warning{color:#ffd06d}
    @media(max-width:800px){.canvas-tools{top:7px;right:7px;gap:5px;padding:4px}.fit-scene{min-height:28px;padding:0 7px}select.detail-select{max-width:140px;min-width:124px;height:28px;min-height:28px}}@media(max-width:480px){.canvas-tools{top:5px;right:5px;gap:4px}.fit-scene{font-size:9px;padding:0 5px}select.detail-select{max-width:120px;min-width:116px;height:28px}}
  </style>
  <style>
    .viewer-empty{position:absolute;z-index:5;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 36px));max-width:460px;padding:22px 24px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;background:#10171df2;border:1px solid #40505e;border-radius:14px;box-shadow:0 18px 60px #0009;color:#bac6d0;font-size:13px;line-height:1.5;pointer-events:auto}
    .viewer-empty strong{color:#f1f5f8;font-size:17px}.viewer-empty button{border:1px solid #2d9c76;background:#123528;color:#dffff2;border-radius:9px;padding:10px 16px;font:inherit;font-weight:700;cursor:pointer}.viewer-empty button:hover{background:#174633;border-color:#4edca5}
  </style>
  <style id="walkcheck-report-theme">${REPORT_THEME_CSS}</style>
  <style id="walkcheck-report-findings-layout">
    #findings{min-height:132px}
    #details{flex:0 1 24vh;min-height:54px;max-height:24vh;overflow:auto}
    #details:has(h3){flex:0 1 24vh;min-height:112px;max-height:24vh}
    @media(max-height:720px) and (min-width:801px){#findings{min-height:104px}#details:has(h3){flex-basis:22vh;min-height:96px;max-height:22vh}}
    @media(max-width:800px){#findings{flex:0 1 auto;min-height:132px;max-height:min(38vh,320px)}#details{flex:0 1 auto;min-height:54px;max-height:min(24vh,220px);overflow:auto}#details:has(h3){min-height:112px;max-height:min(24vh,220px);overflow:auto}}
  </style>
  <style id="walkcheck-report-summary-layout">
    .summary{padding:9px 10px 7px}
    .summary-heading{display:flex;align-items:center;gap:8px;min-width:0;margin:0 0 6px}
    .summary-heading h1{flex:1 1 auto;min-width:0;margin:0;font-size:clamp(18px,1.35vw,22px);line-height:1.12}
    .summary-heading .verdict{padding:6px 8px;font-size:10px}
    .signature-row{gap:5px}
    .metric-grid{grid-template-columns:repeat(3,minmax(0,1fr));margin-top:7px;gap:4px;max-height:none;overflow:visible}
    .metric{min-height:44px;padding:5px 7px}
    .metric b{margin-bottom:2px;font-size:17px}
    .metric span{font-size:10px;line-height:1.25}
    .section-title{padding:8px 12px 6px}
    #details:not(:has(h3)){flex:0 0 auto;min-height:54px;max-height:80px}
    @media(max-width:800px){.summary{padding:9px 10px 8px}}
    @media(max-width:480px){.summary{padding:8px}.summary-heading{align-items:flex-start;gap:6px}.summary-heading h1{font-size:17px}.summary-heading .verdict{padding:5px 7px;font-size:9px}.metric-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.metric{min-height:40px;padding:4px}.metric b{font-size:14px}.metric span{font-size:9px}}
  </style>
</head>
<body>
  <header>
    <div class="brand"><img class="brand-logo" src="${WALKCHECK_LOGO_DATA_URI}" alt="" aria-hidden="true"><span>WALKCHECK <i class="brand-kind">/ REPORT</i></span></div>
    <div class="head-right"><span id="profile"></span><label class="language-control"><span class="visually-hidden" data-copy="language">Interface language</span><select id="language-select" class="language-select" aria-label="Interface language">${UI_LANGUAGES.map(({ code, label }) => `<option value="${code}">${escapeHtml(label)}</option>`).join('')}</select></label></div>
  </header>
  <main>
    <section class="left">
      <div class="toolbar">
        <details id="report-actions" class="action-menu">
          <summary data-copy="reportActions">Actions</summary>
          <div class="action-menu-list">
            <button id="toggle-xray" class="active" type="button" data-copy="xrayOn">X-Ray On</button>
            <button id="export-png" type="button" data-copy="exportPng">Export X-Ray Card (PNG)</button>
            <button id="record-webm" type="button" data-copy="recordWebm">Record 5s Orbit/Probe (WebM)</button>
            <button id="fit-slot" type="button" data-copy="fitSlot" ${report.assetType === 'prop' ? 'disabled' : ''}>Fit Slot Box</button>
            <button id="fit-scene" class="fit-scene" type="button" data-copy="fitScene">Fit scene</button>
            <button id="download-report" type="button" data-copy="downloadReport">Download ZIP</button>
          </div>
        </details>
        ${agentSelector}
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
        <div class="summary-heading"><h1 id="source-name">${escapeHtml(report.source)}</h1><span class="verdict ${report.verdict.toLowerCase()}" id="verdict">${report.verdict}</span></div>
        <p class="signature-row"><span data-copy="localValidation">Local validation · SHA-256</span> <code id="signature" title="${escapeHtml(fullSignature)}">${escapeHtml(displaySignature)}</code><button id="copy-signature" class="copy-signature" type="button" aria-label="Copy SHA-256" title="Copy SHA-256" ${fullSignature ? '' : 'disabled'}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 5.5V3h8v8h-2.5"/><path d="M2.5 5.5h8v8h-8z"/></svg></button></p>
        <div class="metric-grid" role="region" aria-label="Scene metrics" tabindex="0">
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
  <footer><span data-copy="verifiedBy">Verified locally by Walkcheck v0.1.0</span> · <span data-copy="profileLabel">Profile</span>: ${escapeHtml(report.profileName)} · <span data-copy="noUpload">0 bytes uploaded</span></footer>
  <script id="walkcheck-report-data">window.walkcheckReport=${jsonReport};window.walkcheckScene=${jsonScene};window.walkcheckEmbeddedScene=null;</script>
  <script>${bundle}</script>
</body>
</html>`;
}
