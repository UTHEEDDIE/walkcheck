import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import TomSelect from 'tom-select';
import tomSelectCss from 'tom-select/dist/css/tom-select.min.css';
import type { AnalysisReport, Finding } from './types.js';
import { findingCopy } from './report-copy.js';
import type { EmbeddedScenePackage } from './report-package.js';
import { UI_COPY, UI_LANGUAGES, type UiCopyKey, type UiLanguage } from './ui-locales.js';
import { prepareSceneDataForLoader, type SceneDetail } from './scene-detail.js';

interface ViewerGlobals {
  walkcheckReport: AnalysisReport;
  walkcheckScene: string | null;
  walkcheckEmbeddedScene?: EmbeddedScenePackage | null;
}

const globals = window as unknown as ViewerGlobals;
const report = globals.walkcheckReport;
// Reports written before multi-agent navigation did not contain agentResults.
// Normalize once so every viewer path can safely consume both report shapes.
const agentResults = report.agentResults ?? [];
const embeddedScene = globals.walkcheckScene;
const embeddedScenePackage = globals.walkcheckEmbeddedScene ?? null;
const findingsList = document.querySelector<HTMLDivElement>('#findings')!;
const details = document.querySelector<HTMLDivElement>('#details')!;
const statusLine = document.querySelector<HTMLDivElement>('#load-status')!;
const sourceNote = document.querySelector<HTMLSpanElement>('#source-note')!;
const reportActionsMenu = document.querySelector<HTMLDetailsElement>('#report-actions');
const fileInput = document.querySelector<HTMLInputElement>('#scene-files')!;
const canvasHost = document.querySelector<HTMLDivElement>('#canvas-host')!;
const agentSelector = document.querySelector<HTMLSelectElement>('#agent-select');
const languageSelector = document.querySelector<HTMLSelectElement>('#language-select')!;
const detailSelector = document.querySelector<HTMLSelectElement>('#scene-detail')!;
const progressElement = document.querySelector<HTMLProgressElement>('#scene-progress')!;
const copySignatureButton = document.querySelector<HTMLButtonElement>('#copy-signature');
let language: UiLanguage = 'en';
let statusKey = 'noEmbedded';
let statusValues: Record<string, string | number> = {};
let selectedFindingIndex: number | null = null;

reportActionsMenu?.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('.action-menu-list button')) {
    reportActionsMenu.open = false;
  }
});
let sceneSource: ArrayBuffer | string | null = null;
let sceneFileMap: Map<string, string> | undefined;
let sceneObjectUrls: string[] = [];
let parseGeneration = 0;
let languageTomSelect: TomSelect | null = null;
let detailTomSelect: TomSelect | null = null;
let agentTomSelect: TomSelect | null = null;

const tomSelectBaseStyle = document.createElement('style');
tomSelectBaseStyle.id = 'walkcheck-tom-select-base';
tomSelectBaseStyle.textContent = tomSelectCss;
document.head.appendChild(tomSelectBaseStyle);

const tomSelectThemeStyle = document.createElement('style');
tomSelectThemeStyle.id = 'walkcheck-tom-select-theme';
tomSelectThemeStyle.textContent = `
.ts-wrapper{width:176px;min-width:176px;flex:0 0 auto}
.language-control .ts-wrapper{width:176px;min-width:176px}
.detail-control .ts-wrapper{width:min(36vw,205px);min-width:136px}
.agent-select-label .ts-wrapper{width:140px;min-width:140px}
.agent-select-label .ts-control{height:30px;min-height:30px;font-size:11px;padding-right:24px!important;padding-left:12px!important}
.agent-select-label .ts-control:after{right:10px}
.ts-wrapper.single .ts-control{height:36px;min-height:36px;padding:0 24px 0 12px!important;border:1px solid #344653;border-radius:9px;background:linear-gradient(180deg,#1b2731,#141c23);color:#edf4f8;display:flex;align-items:center;justify-content:flex-start;font:inherit;font-size:11px;line-height:1.2;box-shadow:0 3px 12px #0002;cursor:pointer;overflow:visible}
.ts-wrapper.single .ts-control .item{width:100%;text-align:left;color:#edf4f8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.detail-control .ts-wrapper.single .ts-control,.language-control .ts-wrapper.single .ts-control,.agent-select-label .ts-wrapper.single .ts-control{background:linear-gradient(180deg,#1b2731,#141c23)!important;color:#edf4f8}
.ts-wrapper.single .ts-control:after{content:"";position:absolute;right:12px;top:50%;width:7px;height:7px;border-right:1.5px solid #8ba2b0;border-bottom:1.5px solid #8ba2b0;transform:translateY(-65%) rotate(45deg);pointer-events:none}
.ts-wrapper.single.disabled .ts-control{opacity:.55;cursor:wait}
.detail-control .ts-wrapper .ts-control{height:30px;min-height:30px;font-size:10px}
.ts-wrapper.focus .ts-control{border-color:#42ddb0;outline:none}
.ts-dropdown{z-index:10000;width:100%;min-width:0;box-sizing:border-box;background:#172129;border:1px solid #354854;border-radius:10px;box-shadow:0 16px 42px #000b;color:#edf4f8;margin-top:6px;overflow:hidden;padding:6px}
.ts-dropdown .ts-dropdown-content{max-height:min(60vh,420px);overflow-y:auto}
.ts-dropdown .option{padding:8px 12px;border-radius:6px;color:#edf4f8;font:inherit;font-size:12px;line-height:1.3;text-align:left;white-space:normal;overflow-wrap:anywhere}
.ts-dropdown .option.active{background:#253641;color:#fff}
.ts-dropdown .option.selected{background:#1d4a3c;color:#9cf4d0}
@media(max-width:1050px){.detail-control .ts-wrapper{width:min(34vw,190px);min-width:130px}}
@media(max-width:800px){.detail-control .ts-wrapper{width:140px;min-width:124px}.detail-control .ts-wrapper .ts-control{height:28px;min-height:28px;font-size:9px}}
@media(max-width:480px){.detail-control .ts-wrapper{width:120px;min-width:116px}.language-control .ts-wrapper{width:136px;min-width:136px}.agent-select-label .ts-wrapper{width:124px;min-width:124px}}
`;
document.head.appendChild(tomSelectThemeStyle);

function tr(key: UiCopyKey, values: Record<string, string | number> = {}): string {
  return (UI_COPY[language][key] ?? UI_COPY.en[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));
}

function setStatus(key: UiCopyKey, values: Record<string, string | number> = {}): void {
  statusKey = key;
  statusValues = values;
  statusLine.classList.remove('integrity-warning');
  statusLine.textContent = tr(key, values);
  refreshSceneLoadIndicators();
}

function formatSceneFileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.ceil(bytes / 1024))} KiB` : `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}

function refreshSceneLoadIndicators(): void {
  sourceNote.textContent = loadedSceneInfo
    ? tr('loadedLocally', { nodes: loadedSceneInfo.nodes })
    : statusKey === 'downloadingScene' || statusKey === 'downloadingUnknown' || statusKey === 'preparingScene' || statusKey === 'loadingAssets'
      ? `${tr('sceneLoading')} · ${sceneFileName}`
      : tr('notEmbeddedScene');
  sourceNote.title = loadedSceneInfo
    ? tr('sceneFileInfo', { name: loadedSceneInfo.name, size: loadedSceneInfo.size })
    : sceneFileBytes > 0 ? `${sceneFileName} · ${formatSceneFileSize(sceneFileBytes)}` : '';

  if (!sceneIntegrityDisplay || (statusKey !== 'sceneReady' && statusKey !== 'sceneResourcesFailed')) return;
  statusLine.classList.toggle('integrity-warning', sceneIntegrityDisplay.incomplete || Boolean(loadedSceneInfo && !sceneMatchesReport));
  const fileInfo = loadedSceneInfo ? ` · ${tr('sceneFileInfo', { name: loadedSceneInfo.name, size: loadedSceneInfo.size })}` : '';
  statusLine.textContent = `${tr(statusKey as UiCopyKey, statusValues)}${fileInfo} · ${tr('sceneParts', sceneIntegrityDisplay.values)}`;
  if (sceneIntegrityDisplay.sceneVariants > 1) statusLine.textContent += ` · ${tr('sceneVariants', { count: sceneIntegrityDisplay.sceneVariants })}`;
  if (sceneIntegrityDisplay.incomplete) statusLine.textContent += ` · ${tr('sceneIncomplete')}`;
  if (loadedSceneInfo && !sceneMatchesReport) {
    statusLine.textContent += ` · Preview only; report data is for ${report.source}. Analysis overlays are hidden.`;
    statusLine.title = statusLine.textContent;
  } else {
    statusLine.title = '';
  }
}

function setProgress(value: number | null, visible: boolean): void {
  progressElement.hidden = !visible;
  if (!visible) {
    progressElement.removeAttribute('value');
    return;
  }
  if (value === null || !Number.isFinite(value)) progressElement.removeAttribute('value');
  else progressElement.value = Math.max(0, Math.min(100, value));
}

function sceneDetailLabel(): string {
  const key: UiCopyKey = detailSelector.value === 'full' ? 'detailFullMaterials' : detailSelector.value === 'baseColor' ? 'detailBaseColor' : 'detailGeometry';
  return tr(key);
}

function agentTypeName(type: string): string {
  return type === 'pedestrian' ? tr('typePedestrian') : type === 'vehicle' ? tr('typeVehicle') : tr('typeCustom');
}

function agentLabel(agent: (typeof agentResults)[number]): string {
  const canonicalName = agent.type === 'pedestrian' ? 'Pedestrian' : agent.type === 'vehicle' ? 'Vehicle' : '';
  return agent.name === canonicalName ? agentTypeName(agent.type) : `${agent.name} (${agentTypeName(agent.type)})`;
}

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x10151b, 1);
canvasHost.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10151b);
const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 10000);
camera.up.set(0, 1, 0);
camera.position.set(8, 7, 10);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0, 0);
let pointerInteracting = false;
renderer.domElement.addEventListener('pointerdown', () => { pointerInteracting = true; invalidate(); });
renderer.domElement.addEventListener('pointermove', () => { if (pointerInteracting) invalidate(); });
renderer.domElement.addEventListener('wheel', invalidate, { passive: true });
window.addEventListener('pointerup', () => { pointerInteracting = false; });

scene.add(new THREE.HemisphereLight(0xddeeff, 0x242a32, 2.1));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
keyLight.position.set(6, 10, 5);
scene.add(keyLight);
const displayGroup = new THREE.Group();
scene.add(displayGroup);
const gridGroup = new THREE.Group();
displayGroup.add(gridGroup);
let gridHelper: THREE.GridHelper | null = null;
const sceneGroup = new THREE.Group();
displayGroup.add(sceneGroup);
const markerGroup = new THREE.Group();
displayGroup.add(markerGroup);
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const markerMeshes: THREE.Mesh[] = [];
let currentModel: THREE.Object3D | null = null;
let xray: THREE.Mesh | null = null;
let sceneMatchesReport = true;
let renderedSceneMatchesReport = false;
let overlayEnabled = true;
let currentSceneScale = Math.max(...(report.metrics?.boundsMeters.size ?? [4, 3, 4]), 1);
const agentOverlays = new Map<string, THREE.Mesh>();
let slotBox: THREE.Box3Helper | null = null;
let slotBounds: THREE.Box3 | null = null;
let slotBoundsVisible = false;
let currentFocus: { fromPosition: THREE.Vector3; fromTarget: THREE.Vector3; toPosition: THREE.Vector3; toTarget: THREE.Vector3; start: number } | null = null;
let recordingStartedAt = 0;
let recordingStartPosition: THREE.Vector3 | null = null;
let renderFrame: number | null = null;
let renderRequested = true;
let activeLoadingManager: THREE.LoadingManager | null = null;
let activeReader: ReadableStreamDefaultReader<Uint8Array> | null = null;
let activeFetchController: AbortController | null = null;
let sceneIntegrityDisplay: { values: Record<string, number>; sceneVariants: number; incomplete: boolean } | null = null;
let sceneFileName = report.source;
let sceneFileBytes = 0;
let loadedSceneInfo: { name: string; size: string; nodes: number } | null = null;
let temporaryInfoMarker: THREE.Mesh | null = null;
let temporaryInfoMarkerTimeout: number | null = null;

function invalidate(): void {
  renderRequested = true;
  if (renderFrame === null) renderFrame = requestAnimationFrame(animate);
}
controls.addEventListener('change', () => {
  updateCameraClipping();
  invalidate();
});

const verdictClass = report.verdict.toLowerCase();
document.querySelector<HTMLElement>('#verdict')!.textContent = report.verdict;
document.querySelector<HTMLElement>('#verdict')!.className = `verdict ${verdictClass}`;
document.querySelector<HTMLElement>('#profile')!.textContent = `${report.profileName} · ${report.profile}`;
document.querySelector<HTMLElement>('#source-name')!.textContent = report.source;
document.querySelector<HTMLElement>('#signature')!.textContent = report.sourceSha256
  ? `${report.sourceSha256.slice(0, 8)}…${report.sourceSha256.slice(-7)}`
  : 'Not available';
document.querySelector<HTMLElement>('#signature')!.title = report.sourceSha256 ?? 'Not available';

function format(value: number | undefined, digits = 1): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '—';
}

copySignatureButton?.addEventListener('click', async () => {
  if (!report.sourceSha256 || !copySignatureButton) return;
  const button = copySignatureButton;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(report.sourceSha256);
    } else {
      const field = document.createElement('textarea');
      field.value = report.sourceSha256;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      if (!copied) throw new Error('Clipboard access is unavailable.');
    }
    button.classList.add('copied');
    button.setAttribute('aria-label', tr('hashCopied'));
    button.title = tr('hashCopied');
  } catch {
    button.setAttribute('aria-label', tr('hashCopyFailed'));
    button.title = tr('hashCopyFailed');
  }
  window.setTimeout(() => {
    button.classList.remove('copied');
    button.setAttribute('aria-label', tr('copyHash'));
    button.title = tr('copyHash');
  }, 1800);
});

function updateTelemetry(): void {
  const metrics = report.metrics;
  const activeAgentMetrics = agentResults.find((agent) => agent.id === agentSelector?.value)?.metrics ?? metrics;
  const budgets = report.profileBudgets;
  const navigationTelemetry = report.checksPerformed.includes('L3') ? [
    `<span><b>${tr('navInput')}</b> ${activeAgentMetrics?.navInputTriangles ?? '—'} ${tr('trianglesUnit')} · ${activeAgentMetrics?.culledSmallGeometryInstances ?? '—'} ${tr('smallFiltered')}</span>`,
    `<span><b>${tr('floorSampling')}</b> ${format(activeAgentMetrics?.surfaceSampleStepMeters, 2)} m · ${activeAgentMetrics?.surfaceSampleCells?.toLocaleString() ?? '—'} ${tr('cells')}</span>`,
  ] : [];
  document.querySelector<HTMLElement>('#telemetry')!.innerHTML = [
    `<span><b>${tr('triangles')}</b> ${metrics?.triangles ?? '—'} / ${budgets.maxTriangles}</span>`,
    `<span><b>${tr('vram')}</b> ${format(metrics?.estimatedVramMB)} / ${budgets.maxVramMB} MB</span>`,
    `<span><b>${tr('drawCalls')}</b> ${metrics?.drawCalls ?? '—'} / ${budgets.maxDrawCalls}</span>`,
    `<span><b>${tr('connected')}</b> ${format(activeAgentMetrics?.walkableAreaPercent)}%</span>`,
    ...(report.checksPerformed.includes('L3') ? [`<span><b>${tr('areaBreakdown')}</b> ${format(activeAgentMetrics?.navmeshAreaM2, 2)} / ${format(activeAgentMetrics?.rawHorizontalAreaM2, 2)} m²</span>`] : []),
    `<span><b>${tr('verdict')}</b> ${report.verdict}</span>`,
    ...navigationTelemetry,
  ].join('');
}

function selectAgentOverlay(agentId: string): void {
  xray = agentOverlays.get(agentId) ?? null;
  syncReportSceneVisibility();
  const agent = agentResults.find((item) => item.id === agentId);
  if (agent) {
    const walkable = document.querySelector<HTMLElement>('#metric-walkable');
    const holes = document.querySelector<HTMLElement>('#metric-holes');
    const polygons = document.querySelector<HTMLElement>('#metric-polygons');
    if (walkable) walkable.textContent = `${agent.metrics.walkableAreaPercent?.toFixed(1) ?? '—'}%`;
    if (holes) holes.textContent = String(agent.metrics.floorHoleCount ?? '—');
    if (polygons) polygons.textContent = agent.metrics.navmeshPolygons?.toLocaleString() ?? '—';
  }
  updateTelemetry();
  invalidate();
}

function setSceneMatchesReport(matches: boolean): void {
  sceneMatchesReport = matches;
  syncReportSceneVisibility();
  refreshSceneLoadIndicators();
  invalidate();
}

function reportSceneVisible(): boolean {
  return Boolean(currentModel?.visible && renderedSceneMatchesReport && sceneMatchesReport);
}

function syncReportSceneVisibility(): void {
  const visible = reportSceneVisible();
  gridGroup.visible = Boolean(currentModel?.visible);
  markerGroup.visible = visible;
  if (slotBox) slotBox.visible = visible && slotBoundsVisible;
  for (const mesh of agentOverlays.values()) mesh.visible = visible && overlayEnabled && mesh === xray;
  const toggle = document.querySelector<HTMLButtonElement>('#toggle-xray');
  if (toggle) {
    toggle.disabled = !xray || !visible;
    toggle.classList.toggle('active', Boolean(xray?.visible));
    toggle.textContent = !xray || !visible ? tr('xrayUnavailable') : xray.visible ? tr('xrayOn') : tr('xrayOff');
  }
  const exportButton = document.querySelector<HTMLButtonElement>('#export-png');
  const recordButton = document.querySelector<HTMLButtonElement>('#record-webm');
  const fitSceneButton = document.querySelector<HTMLButtonElement>('#fit-scene');
  const fitSlotButton = document.querySelector<HTMLButtonElement>('#fit-slot');
  if (exportButton) exportButton.disabled = !currentModel;
  if (recordButton) recordButton.disabled = !currentModel;
  if (fitSceneButton) fitSceneButton.disabled = !currentModel;
  if (fitSlotButton) {
    fitSlotButton.disabled = !currentModel || !visible || !slotBounds || report.assetType === 'prop';
    fitSlotButton.setAttribute('aria-pressed', String(visible && slotBoundsVisible));
  }
}

function markerPosition(finding: Finding): THREE.Vector3 {
  if (finding.position) return new THREE.Vector3(...finding.position);
  const bounds = report.metrics?.boundsMeters;
  if (bounds) return new THREE.Vector3(
    (bounds.min[0] + bounds.max[0]) / 2,
    (bounds.min[1] + bounds.max[1]) / 2,
    (bounds.min[2] + bounds.max[2]) / 2,
  );
  return new THREE.Vector3();
}

function renderFindingDetails(index: number): void {
  const finding = report.findings[index];
  if (!finding) return;
  const copy = findingCopy(finding, language);
  details.innerHTML = '';
  const title = document.createElement('h3');
  title.textContent = finding.ruleId;
  const message = document.createElement('p');
  message.textContent = copy.message;
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = copy.hint;
  const measured = document.createElement('div');
  measured.className = 'measurement';
  measured.textContent = `${tr('measured')}: ${finding.measured} · ${tr('limit')}: ${typeof finding.limit === 'string' && /[\u0400-\u04ff]/.test(finding.limit) ? copy.limit ?? 'See profile settings' : finding.limit}`;
  details.append(title, message, hint, measured);
}

function removeTemporaryInfoMarker(): void {
  if (temporaryInfoMarkerTimeout !== null) window.clearTimeout(temporaryInfoMarkerTimeout);
  temporaryInfoMarkerTimeout = null;
  if (!temporaryInfoMarker) return;
  markerGroup.remove(temporaryInfoMarker);
  const markerIndex = markerMeshes.indexOf(temporaryInfoMarker);
  if (markerIndex >= 0) markerMeshes.splice(markerIndex, 1);
  temporaryInfoMarker.geometry.dispose();
  const material = temporaryInfoMarker.material;
  if (Array.isArray(material)) material.forEach((item) => item.dispose());
  else material.dispose();
  temporaryInfoMarker = null;
  invalidate();
}

function createFindingMarker(finding: Finding, index: number): THREE.Mesh {
  const color = finding.severity === 'ERROR' ? 0xff465d : finding.severity === 'WARN' ? 0xffc247 : 0x56c7ff;
  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(Math.max(sceneScale() * 0.018, 0.06), 18, 14),
    new THREE.MeshBasicMaterial({ color, depthTest: false }),
  );
  marker.position.copy(markerPosition(finding));
  marker.renderOrder = 20;
  marker.userData.findingIndex = index;
  return marker;
}

function showTemporaryInfoMarker(index: number): void {
  removeTemporaryInfoMarker();
  const finding = report.findings[index];
  if (!finding || finding.severity !== 'INFO') return;
  temporaryInfoMarker = createFindingMarker(finding, index);
  markerGroup.add(temporaryInfoMarker);
  markerMeshes.push(temporaryInfoMarker);
  temporaryInfoMarkerTimeout = window.setTimeout(removeTemporaryInfoMarker, 3200);
  invalidate();
}

function selectFinding(index: number): void {
  const finding = report.findings[index];
  if (!finding) return;
  selectedFindingIndex = index;
  document.querySelectorAll<HTMLElement>('.finding-row').forEach((row) => row.classList.remove('selected'));
  document.querySelector<HTMLElement>(`[data-finding="${index}"]`)?.classList.add('selected');
  renderFindingDetails(index);
  if (window.matchMedia('(max-width: 800px)').matches) {
    requestAnimationFrame(() => details.scrollIntoView({
      block: 'nearest',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    }));
  }
  if (finding.severity === 'INFO') showTemporaryInfoMarker(index);
  else removeTemporaryInfoMarker();
  const position = markerPosition(finding);
  focusOn(position);
}

function renderFindingRows(): void {
  findingsList.innerHTML = '';
  if (report.findings.length === 0) {
    const row = document.createElement('div');
    row.className = 'empty-findings';
    row.textContent = tr('noFindings');
    findingsList.appendChild(row);
    return;
  }
  report.findings.forEach((finding, index) => {
    const copy = findingCopy(finding, language);
    const row = document.createElement('button');
    row.type = 'button';
    row.className = `finding-row ${finding.severity.toLowerCase()}`;
    row.dataset.finding = String(index);
    const title = document.createElement('strong');
    title.textContent = finding.ruleId;
    const text = document.createElement('span');
    text.textContent = copy.message;
    const layer = document.createElement('small');
    const agent = finding.agentId ? agentResults.find((item) => item.id === finding.agentId) : undefined;
    const agentName = finding.agentId
      ? agent ? agentLabel(agent) : finding.agentId
      : null;
    const severity = finding.severity === 'ERROR' ? tr('severityError') : finding.severity === 'WARN' ? tr('severityWarn') : tr('severityInfo');
    layer.textContent = `${finding.layer} · ${severity}${agentName ? ` · ${agentName}` : ''}`;
    row.append(title, text, layer);
    row.addEventListener('click', () => selectFinding(index));
    if (selectedFindingIndex === index) row.classList.add('selected');
    findingsList.appendChild(row);
  });
}

function buildMarkers(): void {
  report.findings.forEach((finding, index) => {
    if (finding.severity === 'INFO') return;
    const marker = createFindingMarker(finding, index);
    markerGroup.add(marker);
    markerMeshes.push(marker);
  });
}

function applyLanguage(nextLanguage: UiLanguage): void {
  language = nextLanguage;
  document.documentElement.lang = language;
  document.querySelectorAll<HTMLElement>('[data-copy]').forEach((element) => {
    const key = element.dataset.copy as UiCopyKey | undefined;
    if (key) element.textContent = tr(key);
  });
  languageSelector.setAttribute('aria-label', tr('language'));
  detailSelector.setAttribute('aria-label', tr('renderDetail'));
  document.querySelector<HTMLButtonElement>('#toggle-xray')!.textContent = !xray || !reportSceneVisible()
    ? tr('xrayUnavailable')
    : xray.visible ? tr('xrayOn') : tr('xrayOff');
  if (agentSelector) {
    agentSelector.setAttribute('aria-label', tr('agent'));
    for (const option of Array.from(agentSelector.options)) {
      const agent = agentResults.find((item) => item.id === option.value);
      if (!agent) continue;
      const text = agentLabel(agent);
      option.textContent = text;
      agentTomSelect?.updateOption(option.value, { value: option.value, text });
    }
    agentTomSelect?.refreshOptions(false);
    agentTomSelect?.refreshItems();
  }
  for (const option of Array.from(detailSelector.options)) {
    const key = option.dataset.copy as UiCopyKey | undefined;
    if (!key) continue;
    const text = tr(key);
    option.textContent = text;
    detailTomSelect?.updateOption(option.value, { value: option.value, text });
  }
  detailTomSelect?.refreshOptions(false);
  detailTomSelect?.refreshItems();
  renderFindingRows();
  if (selectedFindingIndex !== null) renderFindingDetails(selectedFindingIndex);
  updateTelemetry();
  if (statusKey === 'preparingScene' || statusKey === 'loadingAssets' || statusKey === 'sceneReady' || statusKey === 'sceneResourcesFailed') {
    statusValues = { ...statusValues, stage: sceneDetailLabel() };
  }
  setStatus(statusKey as UiCopyKey, statusValues);
  copySignatureButton?.setAttribute('aria-label', tr('copyHash'));
  if (copySignatureButton) copySignatureButton.title = tr('copyHash');
  refreshSceneLoadIndicators();
}

function sceneScale(): number {
  return currentSceneScale;
}

function finiteBox(box: THREE.Box3): boolean {
  return !box.isEmpty()
    && [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z].every(Number.isFinite)
    && box.min.x <= box.max.x && box.min.y <= box.max.y && box.min.z <= box.max.z;
}

function reportBoundsBox(): THREE.Box3 | null {
  const bounds = report.metrics?.boundsMeters;
  if (!bounds || ![...bounds.min, ...bounds.max].every(Number.isFinite)) return null;
  const box = new THREE.Box3(new THREE.Vector3(...bounds.min), new THREE.Vector3(...bounds.max));
  return finiteBox(box) ? box : null;
}

function updateGroundGrid(bounds: THREE.Box3 | null): void {
  if (gridHelper) {
    gridGroup.remove(gridHelper);
    gridHelper.geometry.dispose();
    const materials = Array.isArray(gridHelper.material) ? gridHelper.material : [gridHelper.material];
    materials.forEach((material) => material.dispose());
  }
  const size = bounds?.getSize(new THREE.Vector3()) ?? new THREE.Vector3(4, 3, 4);
  const horizontalSpan = Math.max(size.x, size.z, 1);
  const gridSize = Math.min(Math.max(horizontalSpan * 1.8, 10), 10_000_000);
  const divisions = THREE.MathUtils.clamp(Math.ceil(gridSize / Math.max(horizontalSpan / 40, 0.25)), 16, 256);
  gridHelper = new THREE.GridHelper(gridSize, divisions, 0x46515d, 0x2c343e);
  const floorOffset = Math.max(horizontalSpan * 0.001, 0.01);
  const center = bounds?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3();
  gridHelper.position.set(center.x, bounds ? bounds.min.y - floorOffset : -0.01, center.z);
  gridGroup.add(gridHelper);
}

function setDisplayBounds(bounds: THREE.Box3 | null): void {
  const validBounds = bounds && finiteBox(bounds) ? bounds.clone() : null;
  const center = validBounds?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3();
  currentSceneScale = validBounds
    ? Math.max(...validBounds.getSize(new THREE.Vector3()).toArray(), 1)
    : Math.max(...(report.metrics?.boundsMeters.size ?? [4, 3, 4]), 1);
  displayGroup.position.copy(center).negate();
  displayGroup.updateMatrixWorld(true);
  updateGroundGrid(validBounds);
}

function updateCameraClipping(): void {
  const distance = Math.max(camera.position.distanceTo(controls.target), 0.001);
  const radius = Math.max(currentSceneScale * 0.5, 0.5);
  camera.near = Math.max(Math.min(distance, radius) * 0.0005, 0.001);
  let far = distance + radius * 3 + 10;
  if (slotBoundsVisible && slotBounds) {
    const box = slotBounds.clone().translate(displayGroup.position);
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          far = Math.max(far, camera.position.distanceTo(new THREE.Vector3(x, y, z)) * 1.05 + 1);
        }
      }
    }
  }
  camera.far = Math.max(far, camera.near + 10);
  camera.updateProjectionMatrix();
}

function fitCamera(object?: THREE.Object3D): void {
  let box = object ? new THREE.Box3().setFromObject(object) : new THREE.Box3();
  if (!object && currentModel) box = new THREE.Box3().setFromObject(currentModel);
  const focusGround = Boolean(currentModel && finiteBox(box));
  if (!finiteBox(box)) {
    const reportBounds = currentModel && sceneMatchesReport ? reportBoundsBox() : null;
    box = reportBounds?.applyMatrix4(displayGroup.matrixWorld) ?? new THREE.Box3();
  }
  fitCameraBounds(box, 1.18, focusGround);
}

function fitCameraBounds(input: THREE.Box3, distanceScale = 1.18, focusGround = false): void {
  const box = finiteBox(input) ? input.clone() : new THREE.Box3();
  if (!finiteBox(box)) box.setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3(4, 3, 4));
  const center = box.getCenter(new THREE.Vector3());
  if (focusGround) {
    const size = box.getSize(new THREE.Vector3());
    center.y = box.min.y - Math.max(Math.max(size.x, size.z, 1) * 0.001, 0.01);
  }
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  sphere.radius = Math.max(sphere.radius, 0.5);
  const aspect = Math.max(camera.aspect || canvasHost.clientWidth / Math.max(canvasHost.clientHeight, 1), 0.1);
  const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov / 2);
  const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * aspect);
  const limitingHalfFov = Math.min(verticalHalfFov, horizontalHalfFov);
  const distance = Math.max(sphere.radius / Math.sin(limitingHalfFov) * distanceScale, 2);
  controls.target.copy(center);
  camera.position.copy(center).add(new THREE.Vector3(0.75, 0.56, 1).normalize().multiplyScalar(distance));
  controls.minDistance = 0.01;
  controls.maxDistance = Math.max(distance * 1000, 1000);
  currentSceneScale = Math.max(sphere.radius * 2, 1);
  updateCameraClipping();
  controls.update();
  invalidate();
}

function buildOverlays(): void {
  const overlayEntries = agentResults.length > 0
    ? agentResults.map((agent) => ({ id: agent.id, type: agent.type, mesh: agent.walkableMesh }))
    : report.walkableMesh ? [{ id: 'default', type: 'pedestrian' as const, mesh: report.walkableMesh }] : [];
  for (const agent of overlayEntries) {
    if (agent.mesh.positions.length < 9) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(agent.mesh.positions, 3));
    geometry.setIndex(agent.mesh.indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      color: agent.type === 'vehicle' ? 0x55c7ff : 0x31f5a3,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false,
    }));
    mesh.renderOrder = 10;
    mesh.visible = false;
    displayGroup.add(mesh);
    agentOverlays.set(agent.id, mesh);
  }
  const firstRenderedId = agentOverlays.keys().next().value as string | undefined;
  if (firstRenderedId) {
    if (agentSelector) agentSelector.value = firstRenderedId;
    selectAgentOverlay(firstRenderedId);
  } else {
    const toggle = document.querySelector<HTMLButtonElement>('#toggle-xray')!;
    toggle.disabled = true;
    toggle.classList.remove('active');
    toggle.textContent = tr('xrayUnavailable');
  }

  const bounds = report.metrics?.boundsMeters;
  if (bounds && report.assetType !== 'prop') {
    const centerX = (bounds.min[0] + bounds.max[0]) / 2;
    const centerZ = (bounds.min[2] + bounds.max[2]) / 2;
    const halfX = report.profileBounds.maxX / 2;
    const halfZ = report.profileBounds.maxZ / 2;
    const hasSpaceFinding = report.findings.some((finding) => finding.ruleId.startsWith('L2_BOUNDS_')
      || finding.ruleId === 'L2_PIVOT_OFFSET'
      || finding.ruleId === 'L2_GROUND_ALIGNMENT'
      || finding.ruleId.startsWith('L2_PIVOT_NODE_')
      || finding.ruleId.startsWith('L2_CONNECTOR_'));
    const fits = !hasSpaceFinding && bounds.size[0] <= report.profileBounds.maxX && bounds.size[1] <= report.profileBounds.maxY && bounds.size[2] <= report.profileBounds.maxZ;
    const box = new THREE.Box3(
      new THREE.Vector3(centerX - halfX, 0, centerZ - halfZ),
      new THREE.Vector3(centerX + halfX, report.profileBounds.maxY, centerZ + halfZ),
    );
    slotBounds = box;
    slotBox = new THREE.Box3Helper(box, fits ? 0x37d996 : 0xff465d);
    displayGroup.add(slotBox);
  }
}

function focusOn(position: THREE.Vector3): void {
  if (!reportSceneVisible()) return;
  const displayPosition = displayGroup.localToWorld(position.clone());
  const currentOffset = camera.position.clone().sub(controls.target);
  if (currentOffset.length() < sceneScale() * 0.12) currentOffset.set(1, 0.8, 1);
  const distance = Math.max(currentOffset.length(), sceneScale() * 0.22, 1.5);
  currentOffset.setLength(distance);
  currentFocus = {
    fromPosition: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toPosition: displayPosition.clone().add(currentOffset),
    toTarget: displayPosition,
    start: performance.now(),
  };
  invalidate();
}

function disposeModel(model: THREE.Object3D): void {
  const textures = new Set<THREE.Texture>();
  model.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const material of materials) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
      material.dispose();
    }
  });
  textures.forEach((texture) => texture.dispose());
}

function sceneIntegrity(gltf: GLTF): {
  loadedNodes: number; expectedNodes: number; loadedParts: number; expectedParts: number; sceneVariants: number;
} {
  const json = gltf.parser.json as { nodes?: Array<{ children?: number[]; mesh?: number }>; meshes?: Array<{ primitives?: unknown[] }>; scenes?: Array<{ nodes?: number[] }>; scene?: number };
  const nodes = Array.isArray(json.nodes) ? json.nodes : [];
  const scenes = Array.isArray(json.scenes) ? json.scenes : [];
  const activeScene = scenes[Number.isInteger(json.scene) ? json.scene! : 0];
  const reachable = new Set<number>();
  const pending = [...(activeScene?.nodes ?? [])];
  let expectedParts = 0;
  while (pending.length) {
    const index = pending.pop()!;
    if (!Number.isInteger(index) || index < 0 || index >= nodes.length || reachable.has(index)) continue;
    reachable.add(index);
    const node = nodes[index]!;
    for (const child of node.children ?? []) pending.push(child);
    if (Number.isInteger(node.mesh)) expectedParts += json.meshes?.[node.mesh!]?.primitives?.length ?? 0;
  }
  let loadedNodes = 0;
  let loadedParts = 0;
  gltf.scene.traverse((object) => {
    const association = gltf.parser.associations.get(object);
    if (association?.nodes !== undefined) loadedNodes += 1;
    if (association?.primitives !== undefined) loadedParts += 1;
  });
  return {
    loadedNodes,
    expectedNodes: reachable.size,
    loadedParts,
    expectedParts,
    sceneVariants: scenes.length,
  };
}

function releaseCurrentTextures(): void {
  if (!currentModel) return;
  const textures = new Set<THREE.Texture>();
  currentModel.traverse((object) => {
    const mesh = object as THREE.Mesh;
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const material of materials) {
      for (const [key, value] of Object.entries(material)) {
        if (value instanceof THREE.Texture) {
          textures.add(value);
          (material as unknown as Record<string, unknown>)[key] = null;
        }
      }
      if (material instanceof THREE.MeshStandardMaterial) {
        material.color.setRGB(0.68, 0.71, 0.74);
        material.metalness = 0;
        material.roughness = 1;
        material.emissive.setRGB(0, 0, 0);
        material.needsUpdate = true;
      }
    }
  });
  textures.forEach((texture) => texture.dispose());
  invalidate();
}

function cancelActiveLoad(): void {
  try { activeLoadingManager?.abort(); } catch { /* A browser may not support aborting a loader request. */ }
  activeLoadingManager = null;
  activeFetchController?.abort();
  activeFetchController = null;
  if (activeReader) {
    void activeReader.cancel().catch(() => undefined);
    activeReader = null;
  }
}

function detailForView(): SceneDetail {
  return detailSelector.value === 'full' || detailSelector.value === 'baseColor' ? detailSelector.value : 'geometry';
}

async function renderCurrentScene(): Promise<void> {
  if (sceneSource === null) return;
  const generation = ++parseGeneration;
  try { activeLoadingManager?.abort(); } catch { /* The old parse is still guarded by its generation token. */ }
  activeLoadingManager = null;
  const detail = detailForView();
  setProgress(null, true);
  setStatus('preparingScene', { stage: sceneDetailLabel() });
  // Give the browser one frame to paint the selected loading phase before decoding a large GLB JSON chunk.
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  if (generation !== parseGeneration || sceneSource === null) return;
  const source = sceneSource;
  if (source === null) return;

  const manager = new THREE.LoadingManager();
  activeLoadingManager = manager;
  let loadedResources = 0;
  let totalResources = 0;
  const failedResources: string[] = [];
  const updateAssetProgress = (): void => {
    if (generation !== parseGeneration) return;
    const percent = totalResources > 0 ? (loadedResources / totalResources) * 100 : null;
    setProgress(percent, true);
    setStatus('loadingAssets', { stage: sceneDetailLabel(), loaded: loadedResources, total: totalResources });
  };
  manager.onStart = (_url, itemsLoaded, itemsTotal) => {
    loadedResources = itemsLoaded;
    totalResources = itemsTotal;
    updateAssetProgress();
  };
  manager.onProgress = (_url, itemsLoaded, itemsTotal) => {
    loadedResources = itemsLoaded;
    totalResources = itemsTotal;
    updateAssetProgress();
  };
  manager.onError = (url) => {
    failedResources.push(url.split(/[\\/]/).pop() || url);
  };
  const fileMapForScene = sceneFileMap;
  manager.setURLModifier((url) => {
    if (/^(?:data|blob):/i.test(url)) return url;
    // A dropped scene must never reach the network, even when it contains an
    // absolute URL or a resource the user did not select. Only locally mapped
    // object URLs are allowed to pass.
    if (/^[a-z][a-z\d+.-]*:/i.test(url) || url.startsWith('//')) return 'about:blank';
    if (!fileMapForScene) return 'about:blank';
    const exactMatch = fileMapForScene.get(url);
    if (exactMatch) return exactMatch;
    let clean = url.split(/[?#]/, 1)[0] ?? url;
    try { clean = decodeURIComponent(clean); } catch { /* Keep the original encoded path for basename matching. */ }
    clean = clean.replace(/\\/g, '/');
    const basename = clean.split('/').pop() ?? clean;
    return fileMapForScene.get(clean) ?? fileMapForScene.get(basename) ?? 'about:blank';
  });
  const loader = new GLTFLoader(manager);
  loader.setMeshoptDecoder(MeshoptDecoder);
  try {
    const prepared = prepareSceneDataForLoader(source, detail);
    releaseCurrentTextures();
    try {
      // GLTFLoader parses the JSON and copies the GLB BIN chunk synchronously in parse(); restore the retained source at once.
      loader.parse(prepared.data, '', (gltf) => {
      if (generation !== parseGeneration) {
        disposeModel(gltf.scene);
        return;
      }
      activeLoadingManager = null;
      if (currentModel) {
        sceneGroup.remove(currentModel);
        disposeModel(currentModel);
      }
      displayGroup.position.set(0, 0, 0);
      currentModel = gltf.scene;
      currentModel.visible = true;
      currentModel.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      sceneGroup.add(currentModel);
      const loadedBounds = new THREE.Box3().setFromObject(currentModel);
      setDisplayBounds(finiteBox(loadedBounds) ? loadedBounds : sceneMatchesReport ? reportBoundsBox() : null);
      renderedSceneMatchesReport = sceneMatchesReport;
      syncReportSceneVisibility();
      canvasHost.querySelector('.viewer-empty')?.remove();
      invalidate();
      fitCamera(currentModel);
      setProgress(100, true);
      const integrity = sceneIntegrity(gltf);
      const incomplete = integrity.loadedNodes !== integrity.expectedNodes || integrity.loadedParts !== integrity.expectedParts;
      if (failedResources.length) {
        const names = [...new Set(failedResources)].slice(0, 3).join(', ');
        setStatus('sceneResourcesFailed', { stage: sceneDetailLabel(), count: failedResources.length, error: names });
      } else {
        setStatus('sceneReady', { stage: sceneDetailLabel() });
      }
      sceneIntegrityDisplay = {
        values: { nodes: integrity.loadedNodes, expectedNodes: integrity.expectedNodes, parts: integrity.loadedParts, expectedParts: integrity.expectedParts },
        sceneVariants: integrity.sceneVariants,
        incomplete,
      };
      loadedSceneInfo = { name: sceneFileName, size: formatSceneFileSize(sceneFileBytes), nodes: integrity.loadedNodes };
      refreshSceneLoadIndicators();
      window.setTimeout(() => {
        if (generation === parseGeneration) setProgress(null, false);
      }, 1800);
      }, (error) => {
        if (generation !== parseGeneration) return;
        activeLoadingManager = null;
        setProgress(null, false);
        setStatus('loadError', { error: error instanceof Error ? error.message : String(error) });
      });
    } finally {
      prepared.restore();
    }
  } catch (error) {
    if (generation === parseGeneration) {
      activeLoadingManager = null;
      setProgress(null, false);
      setStatus('loadError', { error: error instanceof Error ? error.message : String(error) });
    }
  }
}

async function readStream(reader: ReadableStreamDefaultReader<Uint8Array>, totalBytes: number, name: string, generation: number): Promise<Uint8Array> {
  activeReader = reader;
  const knownTotal = Number.isFinite(totalBytes) && totalBytes > 0 ? totalBytes : 0;
  const output = knownTotal ? new Uint8Array(knownTotal) : null;
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (generation !== parseGeneration) throw new Error('Scene loading was superseded by a newer selection.');
      loaded += value.byteLength;
      if (output) {
        if (loaded > output.byteLength) throw new Error('Scene response exceeded its declared content length.');
        output.set(value, loaded - value.byteLength);
      } else chunks.push(value);
      const loadedMiB = (loaded / (1024 * 1024)).toFixed(1);
      const totalMiB = knownTotal ? (knownTotal / (1024 * 1024)).toFixed(1) : undefined;
      const messageValues: Record<string, string | number> = totalMiB ? { name, loaded: loadedMiB, total: totalMiB } : { name, loaded: loadedMiB };
      setStatus(totalMiB ? 'downloadingScene' : 'downloadingUnknown', messageValues);
      setProgress(knownTotal ? (loaded / knownTotal) * 100 : null, true);
    }
  } finally {
    if (activeReader === reader) activeReader = null;
    reader.releaseLock();
  }
  if (knownTotal && loaded !== knownTotal) throw new Error(`Scene download ended early (${loaded} of ${knownTotal} bytes).`);
  if (output) return output;
  const combined = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}

const MAX_BROWSER_PREVIEW_BYTES = 512 * 1024 * 1024;

function setSceneSource(source: ArrayBuffer | string, fileMap: Map<string, string> | undefined, generation: number): void {
  if (generation !== parseGeneration) return;
  sceneSource = source;
  sceneFileMap = fileMap;
  detailSelector.disabled = false;
  detailTomSelect?.enable();
  void renderCurrentScene();
}

function revokeSceneFiles(): void {
  for (const url of sceneObjectUrls) URL.revokeObjectURL(url);
  sceneObjectUrls = [];
}

function externalResourceUris(resources: Array<{ uri: string; sha256: string; size: number }> | undefined): string[] {
  return (resources ?? [])
    .map((resource) => resource.uri)
    .filter((uri) => typeof uri === 'string' && uri.length > 0 && !/^(?:data|blob):/i.test(uri) && !/^[a-z][a-z\d+.-]*:/i.test(uri) && !uri.startsWith('//') && !uri.startsWith('/'));
}

function externalUrisFromGlb(bytes: Uint8Array): string[] {
  if (bytes.byteLength < 20) throw new Error('The selected GLB header is incomplete.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2 || view.getUint32(8, true) !== bytes.byteLength) {
    throw new Error('The selected GLB header is invalid.');
  }
  let offset = 12;
  while (offset + 8 <= bytes.byteLength) {
    const chunkLength = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    const start = offset + 8;
    const end = start + chunkLength;
    if (end > bytes.byteLength) throw new Error('The selected GLB contains a truncated chunk.');
    if (chunkType === 0x4e4f534a) {
      let document: { buffers?: Array<{ uri?: unknown }>; images?: Array<{ uri?: unknown }> };
      try { document = JSON.parse(new TextDecoder().decode(bytes.subarray(start, end))) as typeof document; }
      catch { throw new Error('The selected GLB JSON chunk is invalid.'); }
      return [...(document.buffers ?? []), ...(document.images ?? [])]
        .map((resource) => resource.uri)
        .filter((uri): uri is string => typeof uri === 'string' && uri.length > 0 && !/^(?:data|blob):/i.test(uri) && !/^[a-z][a-z\d+.-]*:/i.test(uri) && !uri.startsWith('//') && !uri.startsWith('/'));
    }
    offset = end;
  }
  throw new Error('The selected GLB has no JSON chunk.');
}

function makeSceneFileMap(uris: string[], files: File[]): Map<string, string> {
  const fileMap = new Map<string, string>();
  for (const file of files) {
    const url = URL.createObjectURL(file);
    sceneObjectUrls.push(url);
    fileMap.set(file.name, url);
    const relativeName = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
    if (relativeName) {
      fileMap.set(relativeName.replace(/^[^/]+\//, ''), url);
      fileMap.set(relativeName, url);
    }
  }
  for (const uri of uris) {
    let clean = uri.split(/[?#]/, 1)[0] ?? uri;
    try { clean = decodeURIComponent(clean); } catch { /* Keep URL-escaped path segments for the filename fallback. */ }
    clean = clean.replace(/\\/g, '/').replace(/^\.\//, '');
    const exact = fileMap.get(uri) ?? fileMap.get(clean) ?? fileMap.get(clean.split('/').pop() ?? clean);
    if (exact) {
      fileMap.set(uri, exact);
      fileMap.set(clean, exact);
    }
  }
  return fileMap;
}

function normalizedResourcePath(path: string): string {
  let clean = path.split(/[?#]/, 1)[0] ?? path;
  try { clean = decodeURIComponent(clean); } catch { /* Preserve undecodable file names. */ }
  return clean.replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
}

function matchingResourceFile(uri: string, modelFile: File, files: File[]): File | null {
  const wanted = normalizedResourcePath(uri);
  const basename = wanted.split('/').pop() ?? wanted;
  const candidates = files.filter((file) => file !== modelFile);
  const exact = candidates.filter((file) => {
    const relative = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const normalized = normalizedResourcePath(relative).replace(/^[^/]+\//, '');
    return normalized === wanted;
  });
  if (exact.length === 1) return exact[0] ?? null;
  if (exact.length > 1) return null;
  const byName = candidates.filter((file) => normalizedResourcePath(file.name) === basename);
  return byName.length === 1 ? byName[0] ?? null : null;
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const input = new Uint8Array(bytes.byteLength);
  input.set(bytes);
  const digest = await crypto.subtle.digest('SHA-256', input.buffer);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function reportSourceMatches(
  name: string,
  bytes: Uint8Array,
  readResource?: (uri: string) => Promise<Uint8Array | null>,
): Promise<boolean> {
  const expectedName = report.source.split(/[\\/]/).pop()?.toLowerCase();
  if (!expectedName || name.split(/[\\/]/).pop()?.toLowerCase() !== expectedName || !report.sourceSha256) return false;
  try {
    if (await sha256Hex(bytes) !== report.sourceSha256.toLowerCase()) return false;
    for (const resource of report.sourceResources ?? []) {
      const resourceBytes = await readResource?.(resource.uri);
      if (!resourceBytes || resourceBytes.byteLength !== resource.size) return false;
      if (await sha256Hex(resourceBytes) !== resource.sha256.toLowerCase()) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function acceptFiles(files: FileList | File[]): void {
  const list = Array.from(files);
  const modelFile = list.find((file) => /\.(glb|gltf)$/i.test(file.name));
  if (!modelFile) {
    setStatus('chooseScene');
    return;
  }
  cancelActiveLoad();
  const generation = ++parseGeneration;
  revokeSceneFiles();
  if (currentModel) currentModel.visible = false;
  renderedSceneMatchesReport = false;
  setSceneMatchesReport(false);
  sceneSource = null;
  sceneFileMap = undefined;
  sceneIntegrityDisplay = null;
  loadedSceneInfo = null;
  sceneFileName = modelFile.name;
  sceneFileBytes = modelFile.size;
  detailSelector.disabled = true;
  detailTomSelect?.disable();
  setProgress(null, true);
  setStatus('downloadingScene', {
    name: modelFile.name,
    loaded: '0.0',
    total: (modelFile.size / (1024 * 1024)).toFixed(1),
  });
  const selectedBytes = list.reduce((sum, file) => sum + file.size, 0);
  if (selectedBytes > MAX_BROWSER_PREVIEW_BYTES) {
    setProgress(null, false);
    setStatus('loadError', { error: 'The interactive browser preview is limited to 512 MiB total. Analysis and ZIP packaging are separate and can use a higher configured limit.' });
    return;
  }
  const resourceFiles = list.filter((file) => file !== modelFile);
  void (async () => {
    try {
      const reader = modelFile.stream().getReader();
      const bytes = await readStream(reader, modelFile.size, modelFile.name, generation);
      if (generation !== parseGeneration) return;
      if (!bytes.byteLength) throw new Error('The selected scene file is empty.');
      const matchesReport = await reportSourceMatches(modelFile.name, bytes, async (uri) => {
        const file = matchingResourceFile(uri, modelFile, list);
        return file ? new Uint8Array(await file.arrayBuffer()) : null;
      });
      if (generation !== parseGeneration) return;
      setSceneMatchesReport(matchesReport);
      if (/\.glb$/i.test(modelFile.name)) {
        const uriMap = makeSceneFileMap(externalUrisFromGlb(bytes), resourceFiles);
        setSceneSource(bytes.buffer as ArrayBuffer, uriMap.size ? uriMap : undefined, generation);
      } else {
        const source = new TextDecoder().decode(bytes);
        let document: { buffers?: Array<{ uri?: unknown }>; images?: Array<{ uri?: unknown }> };
        try { document = JSON.parse(source) as typeof document; } catch { throw new Error('The selected glTF file is not valid JSON.'); }
        const resourceUris = [...(document.buffers ?? []), ...(document.images ?? [])]
          .map((resource) => resource.uri)
          .filter((uri): uri is string => typeof uri === 'string' && uri.length > 0 && !/^(?:data|blob):/i.test(uri) && !/^[a-z][a-z\d+.-]*:/i.test(uri) && !uri.startsWith('//') && !uri.startsWith('/'));
        const uriMap = makeSceneFileMap(resourceUris, resourceFiles);
        setSceneSource(source, uriMap.size ? uriMap : undefined, generation);
      }
    } catch (error) {
      if (generation !== parseGeneration) return;
      setProgress(null, false);
      setStatus('loadError', { error: error instanceof Error ? error.message : String(error) });
      revokeSceneFiles();
    }
  })();
}

async function loadServedScene(): Promise<void> {
  cancelActiveLoad();
  if (currentModel) currentModel.visible = false;
  renderedSceneMatchesReport = false;
  setSceneMatchesReport(false);
  const generation = ++parseGeneration;
  sceneIntegrityDisplay = null;
  loadedSceneInfo = null;
  sceneFileName = report.source;
  sceneFileBytes = 0;
  const controller = new AbortController();
  activeFetchController = controller;
  setProgress(null, true);
  try {
    const isGltf = report.source.toLowerCase().endsWith('.gltf');
    const response = await fetch(isGltf ? '/__walkcheck/scene.gltf' : '/__walkcheck/scene.glb', { cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw new Error(`Local scene request failed (${response.status}).`);
    const total = Number(response.headers.get('content-length')) || 0;
    if (total > MAX_BROWSER_PREVIEW_BYTES) throw new Error('The interactive browser preview is limited to 512 MiB. Analysis and ZIP packaging are separate and can use a higher configured limit.');
    if (!response.body) throw new Error('The local scene response has no readable body.');
    const bytes = await readStream(response.body.getReader(), total, report.source, generation);
    if (generation !== parseGeneration) return;
    if (!bytes.byteLength) throw new Error('The local scene response was empty.');
    const matchesReport = await reportSourceMatches(report.source, bytes, async (uri) => {
      const url = makeServedSceneFileMap([uri]).get(uri);
      if (!url) return null;
      const resourceResponse = await fetch(url, { cache: 'no-store', signal: controller.signal });
      if (!resourceResponse.ok) return null;
      return new Uint8Array(await resourceResponse.arrayBuffer());
    });
    if (activeFetchController === controller) activeFetchController = null;
    if (generation !== parseGeneration) return;
    setSceneMatchesReport(matchesReport);
    sceneFileBytes = bytes.byteLength;
    if (isGltf) {
      const source = new TextDecoder().decode(bytes);
      let document: { buffers?: Array<{ uri?: unknown }>; images?: Array<{ uri?: unknown }> };
      try { document = JSON.parse(source) as typeof document; } catch { throw new Error('The local glTF response is not valid JSON.'); }
      const resourceUris = [...(document.buffers ?? []), ...(document.images ?? [])]
        .map((resource) => resource.uri)
        .filter((uri): uri is string => typeof uri === 'string' && uri.length > 0 && !/^(?:data|blob):/i.test(uri) && !/^[a-z][a-z\d+.-]*:/i.test(uri) && !uri.startsWith('//') && !uri.startsWith('/'));
      const fileMap = makeServedSceneFileMap(resourceUris);
      setSceneSource(source, fileMap, generation);
    } else {
      const fileMap = makeServedSceneFileMap(externalResourceUris(report.sourceResources));
      setSceneSource(bytes.buffer as ArrayBuffer, fileMap.size ? fileMap : undefined, generation);
    }
  } catch (error) {
    if (generation !== parseGeneration) return;
    if (activeFetchController === controller) activeFetchController = null;
    setProgress(null, false);
    setStatus('loadError', { error: error instanceof Error ? error.message : String(error) });
  }
}

function makeServedSceneFileMap(uris: string[]): Map<string, string> {
  const fileMap = new Map<string, string>();
  for (const uri of uris) {
    let clean = uri.split(/[?#]/, 1)[0] ?? uri;
    try { clean = decodeURIComponent(clean); } catch { /* Keep URL-escaped path segments when decoding is not valid. */ }
    clean = clean.replace(/\\/g, '/');
    const endpoint = `/__walkcheck/assets/${clean.split('/').map((part) => encodeURIComponent(part)).join('/')}`;
    const localUrl = new URL(endpoint, window.location.href).href;
    fileMap.set(uri, localUrl);
    fileMap.set(clean, localUrl);
  }
  return fileMap;
}

fileInput.addEventListener('change', () => {
  if (fileInput.files?.length) acceptFiles(fileInput.files);
});
canvasHost.addEventListener('dragover', (event) => {
  event.preventDefault();
  canvasHost.classList.add('dragging');
});
canvasHost.addEventListener('dragleave', () => canvasHost.classList.remove('dragging'));
canvasHost.addEventListener('drop', (event) => {
  event.preventDefault();
  canvasHost.classList.remove('dragging');
  if (event.dataTransfer?.files.length) acceptFiles(event.dataTransfer.files);
});

renderer.domElement.addEventListener('click', (event) => {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(markerMeshes, false)[0]?.object;
  if (hit) selectFinding(Number(hit.userData.findingIndex));
});

document.querySelector<HTMLButtonElement>('#toggle-xray')!.addEventListener('click', (event) => {
  if (!xray || !reportSceneVisible()) return;
  overlayEnabled = !overlayEnabled;
  for (const mesh of agentOverlays.values()) mesh.visible = overlayEnabled && mesh === xray;
  (event.currentTarget as HTMLButtonElement).classList.toggle('active', overlayEnabled);
  (event.currentTarget as HTMLButtonElement).textContent = overlayEnabled ? tr('xrayOn') : tr('xrayOff');
  invalidate();
});

document.querySelector<HTMLButtonElement>('#fit-scene')?.addEventListener('click', () => {
  if (currentModel) {
    slotBoundsVisible = false;
    syncReportSceneVisibility();
    fitCamera();
  }
});

document.querySelector<HTMLButtonElement>('#fit-slot')?.addEventListener('click', () => {
  if (slotBounds && reportSceneVisible()) {
    slotBoundsVisible = true;
    syncReportSceneVisibility();
    fitCameraBounds(slotBounds.clone().translate(displayGroup.position), 1.18);
  }
});
document.querySelector<HTMLButtonElement>('#choose-scene')?.addEventListener('click', () => fileInput.click());

const tomSelectDefaults = {
  controlInput: null,
  maxItems: 1,
  create: false,
  dropdownParent: 'body',
} as const;
languageTomSelect = new TomSelect(languageSelector, {
  ...tomSelectDefaults,
  onChange: (value: string) => applyLanguage(UI_LANGUAGES.find((item) => item.code === value)?.code ?? 'en'),
});
detailTomSelect = new TomSelect(detailSelector, {
  ...tomSelectDefaults,
  onChange: () => void renderCurrentScene(),
});
if (agentSelector) {
  agentTomSelect = new TomSelect(agentSelector, {
    ...tomSelectDefaults,
    onChange: (value: string) => selectAgentOverlay(value),
  });
}
function bindTomSelectKeyboard(control: TomSelect | null): void {
  if (!control) return;
  control.control.tabIndex = 0;
  control.control.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    control.close();
    control.blur();
  });
}
for (const control of [languageTomSelect, detailTomSelect, agentTomSelect]) bindTomSelectKeyboard(control);
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (reportActionsMenu?.open) reportActionsMenu.open = false;
  for (const control of [languageTomSelect, detailTomSelect, agentTomSelect]) control?.close();
}, true);
document.addEventListener('pointerdown', (event) => {
  const target = event.target as Node;
  if (reportActionsMenu?.open && !reportActionsMenu.contains(target)) reportActionsMenu.open = false;
  for (const control of [languageTomSelect, detailTomSelect, agentTomSelect]) {
    if (!control?.isOpen) continue;
    if (control.wrapper.contains(target) || control.dropdown.contains(target)) continue;
    control.close();
  }
}, true);

const downloadReportButton = document.querySelector<HTMLButtonElement>('#download-report');
downloadReportButton?.addEventListener('click', (event) => {
  const button = event.currentTarget as HTMLButtonElement;
  if (window.location.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    setStatus('reportPackageError', { error: 'Open the report through the Walkcheck local server to create a streamed ZIP package.' });
    return;
  }
  const link = document.createElement('a');
  link.href = '/__walkcheck/report.zip';
  link.download = `${fileStem()}-walkcheck-report.zip`;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  button.disabled = true;
  setStatus('preparingReportPackage');
  window.setTimeout(() => { button.disabled = false; }, 2000);
});
if (new URLSearchParams(window.location.search).get('package') === '1') downloadReportButton?.remove();

document.querySelector<HTMLButtonElement>('#export-png')!.addEventListener('click', () => {
  if (!currentModel) return;
  const source = renderer.domElement;
  const output = document.createElement('canvas');
  const bannerHeight = 82;
  output.width = source.width;
  output.height = source.height + bannerHeight;
  const context = output.getContext('2d');
  if (!context) return;
  context.drawImage(source, 0, 0);
  context.fillStyle = '#111820';
  context.fillRect(0, source.height, output.width, bannerHeight);
  const margin = Math.max(12, Math.min(28, Math.round(output.width * 0.022)));
  const gap = Math.max(8, Math.round(output.width * 0.012));
  const columnWidth = (output.width - margin * 2 - gap * 3) / 4;
  const baseFontSize = Math.max(11, Math.min(18, Math.round(output.width * 0.018)));
  const drawFittedText = (text: string, x: number, y: number, maxWidth: number, color: string, weight = 600): void => {
    let fontSize = baseFontSize;
    context!.fillStyle = color;
    context!.textAlign = 'left';
    context!.font = `${weight} ${fontSize}px Arial, sans-serif`;
    while (fontSize > 10 && context!.measureText(text).width > maxWidth) {
      fontSize -= 1;
      context!.font = `${weight} ${fontSize}px Arial, sans-serif`;
    }
    context!.fillText(text, x, y, Math.max(1, maxWidth));
  };
  const firstRow = [
    `Triangles ${report.metrics?.triangles ?? '—'} / ${report.profileBudgets.maxTriangles}`,
    `VRAM ${format(report.metrics?.estimatedVramMB)} / ${report.profileBudgets.maxVramMB} MB`,
    `Draw Calls ${report.metrics?.drawCalls ?? '—'} / ${report.profileBudgets.maxDrawCalls}`,
    `${tr('connected')} ${format(report.metrics?.walkableAreaPercent)}%`,
  ];
  firstRow.forEach((text, index) => drawFittedText(text, margin + index * (columnWidth + gap), source.height + 30, columnWidth, '#edf4fa'));
  const secondRowY = source.height + 61;
  const verdictWidth = Math.min(columnWidth, output.width * 0.24);
  const metadataX = margin + verdictWidth + gap;
  const metadataWidth = Math.max(1, output.width - margin - metadataX);
  drawFittedText(`Verdict ${report.verdict}`, margin, secondRowY, verdictWidth, report.verdict === 'REJECT' ? '#ff6479' : report.verdict === 'WARN' ? '#ffcb5c' : '#42dfa3');
  drawFittedText(`Verified locally by Walkcheck v0.0.1 · Profile: ${report.profileName} · 0 bytes uploaded`, metadataX, secondRowY, metadataWidth, '#aab7c4', 400);
  output.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    download(url, `${fileStem()}-xray.png`);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
});

document.querySelector<HTMLButtonElement>('#record-webm')!.addEventListener('click', () => {
  if (!currentModel) return;
  const canvas = renderer.domElement as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream };
  if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
    setStatus('webmUnavailable');
    return;
  }
  const stream = canvas.captureStream(30);
  const chunks: BlobPart[] = [];
  const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    .find((candidate) => MediaRecorder.isTypeSupported(candidate));
  if (!mimeType) {
    stream.getTracks().forEach((track) => track.stop());
    setStatus('webmUnsupported');
    return;
  }
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType });
  } catch {
    stream.getTracks().forEach((track) => track.stop());
    setStatus('webmStartError');
    return;
  }
  recordingStartPosition = camera.position.clone();
  recordingStartedAt = performance.now();
  recorder.addEventListener('dataavailable', (event) => {
    if (event.data.size) chunks.push(event.data);
  });
  recorder.addEventListener('stop', () => {
    if (recordingStartPosition) camera.position.copy(recordingStartPosition);
    controls.update();
    stream.getTracks().forEach((track) => track.stop());
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    download(url, `${fileStem()}-orbit.webm`);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('webmReady');
    recordingStartPosition = null;
    invalidate();
  });
  setStatus('webmRecording');
  try {
    recorder.start();
    invalidate();
  } catch {
    stream.getTracks().forEach((track) => track.stop());
    recordingStartPosition = null;
    setStatus('webmStartError');
    return;
  }
  window.setTimeout(() => recorder.state === 'recording' && recorder.stop(), 5000);
});

function fileStem(): string {
  return report.source.replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/gi, '-') || 'scene';
}

function download(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
}

function resize(): void {
  const width = Math.max(1, canvasHost.clientWidth);
  const height = Math.max(1, canvasHost.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  invalidate();
}
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvasHost);
resize();

function animate(time: number): void {
  renderFrame = null;
  let animated = false;
  if (currentFocus) {
    const t = Math.min(1, (time - currentFocus.start) / 650);
    const eased = 1 - (1 - t) * (1 - t) * (1 - t);
    camera.position.lerpVectors(currentFocus.fromPosition, currentFocus.toPosition, eased);
    controls.target.lerpVectors(currentFocus.fromTarget, currentFocus.toTarget, eased);
    animated = true;
    if (t >= 1) currentFocus = null;
  }
  if (recordingStartPosition) {
    const t = Math.min(1, (time - recordingStartedAt) / 5000);
    const offset = recordingStartPosition.clone().sub(controls.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), t * Math.PI * 2);
    camera.position.copy(controls.target).add(offset);
    animated = true;
  }
  const controlsChanged = controls.update();
  if (renderRequested || animated || controlsChanged) renderer.render(scene, camera);
  renderRequested = false;
  if ((animated || controlsChanged) && renderFrame === null) renderFrame = requestAnimationFrame(animate);
}

renderFindingRows();
setDisplayBounds(null);
buildMarkers();
updateTelemetry();
buildOverlays();
syncReportSceneVisibility();
applyLanguage('en');
fitCamera();
invalidate();

function decodeEmbeddedBase64(data: string): Uint8Array {
  if (data.length * 3 / 4 > MAX_BROWSER_PREVIEW_BYTES) {
    throw new Error('The embedded scene exceeds the 512 MiB browser preview limit.');
  }
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

try {
  if (embeddedScenePackage?.format === 'glb') {
    const bytes = decodeEmbeddedBase64(embeddedScenePackage.data);
    sceneFileName = report.source;
    sceneFileBytes = bytes.byteLength;
    setSceneSource(bytes.buffer as ArrayBuffer, undefined, parseGeneration);
  } else if (embeddedScenePackage?.format === 'gltf') {
    if (!Array.isArray(embeddedScenePackage.resourceData)) throw new Error('The embedded glTF resource list is invalid.');
    sceneFileName = report.source;
    sceneFileBytes = new TextEncoder().encode(embeddedScenePackage.data).byteLength
      + embeddedScenePackage.resourceData.reduce((sum, resource) => {
        const separator = resource.indexOf(',');
        const base64 = separator >= 0 ? resource.slice(separator + 1) : '';
        const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
        return sum + Math.max(0, Math.floor(base64.length * 3 / 4) - padding);
      }, 0);
    if (sceneFileBytes > MAX_BROWSER_PREVIEW_BYTES) throw new Error('The embedded scene exceeds the 512 MiB browser preview limit.');
    setSceneSource(embeddedScenePackage.data, new Map(Object.entries(embeddedScenePackage.resources).map(([path, index]) => [path, embeddedScenePackage.resourceData[index]!])), parseGeneration);
  } else if (embeddedScene) {
    const bytes = decodeEmbeddedBase64(embeddedScene);
    sceneFileName = report.source;
    sceneFileBytes = bytes.byteLength;
    setSceneSource(bytes.buffer as ArrayBuffer, undefined, parseGeneration);
  } else if (new URLSearchParams(window.location.search).get('scene') === 'served') {
    void loadServedScene();
  } else {
    setStatus('noEmbedded');
  }
} catch (error) {
  setProgress(null, false);
  setStatus('loadError', { error: error instanceof Error ? error.message : String(error) });
}

window.addEventListener('pagehide', revokeSceneFiles);
