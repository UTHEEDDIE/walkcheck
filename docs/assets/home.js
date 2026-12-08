let THREE = null;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const safeStore = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  },
};

const motionButton = $("#motion-toggle");
const motionPref = window.matchMedia("(prefers-reduced-motion: reduce)");
let motionOn = safeStore.get("walkcheck-motion");
motionOn = motionOn === "on" ? true : motionOn === "off" ? false : !motionPref.matches;

function setMotion(value, persist = true) {
  motionOn = Boolean(value);
  document.body.dataset.motion = motionOn ? "on" : "off";
  motionButton.setAttribute("aria-pressed", String(motionOn));
  motionButton.setAttribute("aria-label", "Turn motion " + (motionOn ? "off" : "on"));
  $("#motion-state").textContent = motionOn ? "ON" : "OFF";
  if (persist) safeStore.set("walkcheck-motion", motionOn ? "on" : "off");
  motionOn ? startRenderLoop() : stopRenderLoop();
  renderScene();
}
motionButton.addEventListener("click", () => setMotion(!motionOn));

$$(".mobile-nav nav a").forEach((link) => {
  link.addEventListener("click", () => { link.closest("details").open = false; });
});

const layerData = {
  L0: {
    title: "Read the file safely.",
    label: "INPUT GATE",
    state: "STOP ON ERROR",
    copy: "Checks the glTF 2.0 container, required resources and input limits before deeper analysis. Malformed files and unsafe resource sizes stop here.",
    rules: [["GLTF_ANIMATION_SAMPLER_ACCESSOR_WITH_BYTESTRIDE", "error"], ["L0_TEXTURE_BYTES_LIMIT", "error"]],
    example: "Example: invalid accessor layout or a resource limit stops the run before geometry checks.",
  },
  L1: {
    title: "Measure runtime budgets.",
    label: "PERFORMANCE",
    state: "BUDGET CHECK",
    copy: "Counts triangles and draw calls, estimates texture and geometry VRAM, and checks material and texture settings against the selected profile.",
    rules: [["L1_TRIANGLE_BUDGET", "error"], ["L1_DRAW_CALL_BUDGET", "error"], ["L1_VRAM_BUDGET", "error"], ["L1_TEXTURE_SIZE", "warn"]],
    example: "Example: a file may pass glTF validation and still exceed the target profile's triangle or VRAM budget.",
  },
  L2: {
    title: "Check world-space fit.",
    label: "SPACE & TRANSFORMS",
    state: "BOUNDS / GROUND",
    copy: "Measures world-space bounds, scale, pivots, ground contact and detached geometry against the selected asset class.",
    rules: [["L2_BOUNDS_X/Y/Z", "error"], ["L2_GROUND_ALIGNMENT", "error"], ["L2_SCALE_ANOMALY", "warn"], ["L2_DETACHED_CLUSTERS", "warn"]],
    example: "Example: a building exported at the wrong scale or with a raised floor gets a measured position and target when available.",
  },
  L3: {
    title: "Inspect floor geometry.",
    label: "GEOMETRY",
    state: "SURFACE CHECK",
    copy: "Samples floors and openings, then checks for holes, unsupported edges and single-sided walls that leave an agent exposed.",
    rules: [["L3_FLOOR_HOLE", "error"], ["L3_FLOOR_EDGE", "warn"], ["L3_SINGLE_SIDED_WALLS", "error"]],
    example: "Example: a floor gap is attached to a world position so it can be found in the source scene.",
  },
  L4: {
    title: "Trace reachable space.",
    label: "WALKABILITY",
    state: "NAVMESH / ROUTES",
    copy: "Builds an agent-sized navigation mesh and checks starts, required zones, bottlenecks, disconnected areas and configured connector routes.",
    rules: [["L4_BOTTLENECK", "error"], ["L4_ZONE_UNREACHABLE", "error"], ["L4_CONNECTOR_ROUTE_UNREACHABLE", "error"], ["L4_DISCONNECTED_ISLANDS", "warn"]],
    example: "Example: the street report marks the east connector unreachable because a cross-wall divides the connected walkable area.",
  },
};

function selectLayer(id, focus = false) {
  const data = layerData[id];
  if (!data) return;
  $$(".layer-tab").forEach((tab) => {
    const active = tab.dataset.layer === id;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active && focus) tab.focus();
  });
  $("#layer-panel").setAttribute("aria-labelledby", "layer-tab-" + id);
  $("#layer-number").textContent = id + " / " + data.label;
  $("#layer-title").textContent = data.title;
  $("#layer-state").textContent = data.state;
  $("#layer-description").textContent = data.copy;
  $("#layer-example").textContent = data.example;
  $("#layer-diagram").dataset.layer = id;
  $("#layer-diagram").setAttribute("aria-label", "Schematic for layer " + id + ": " + data.example);
  const rules = $("#layer-rules");
  rules.replaceChildren(...data.rules.map(([text, severity]) => {
    const chip = document.createElement("span");
    chip.className = "rule-chip is-" + severity;
    chip.textContent = text;
    return chip;
  }));
}

$$(".layer-tab").forEach((tab) => {
  tab.addEventListener("click", () => selectLayer(tab.dataset.layer));
  tab.addEventListener("keydown", (event) => {
    const tabs = $$(".layer-tab");
    const index = tabs.indexOf(tab);
    const next = event.key === "ArrowDown" || event.key === "ArrowRight" ? (index + 1) % tabs.length
      : event.key === "ArrowUp" || event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length
        : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1;
    if (next >= 0) {
      event.preventDefault();
      selectLayer(tabs[next].dataset.layer, true);
    }
  });
});
selectLayer("L0");

const jsonTabs = $$(".json-tab");
let jsonExamples = null;
let jsonMode = "raw";
function displayJSON(mode) {
  if (!jsonExamples) return;
  jsonMode = mode;
  const active = mode === "raw";
  jsonTabs.forEach((tab) => {
    const selected = tab.dataset.json === mode;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  const object = jsonExamples[mode];
  $("#json-code code").textContent = JSON.stringify(object, null, 2);
  $("#json-code").setAttribute("aria-labelledby", active ? "json-tab-raw" : "json-tab-compact");
  $("#json-view-label").textContent = active ? "FULL REPORT / ALL FINDINGS" : "AGENT VIEW / ACTIONABLE FIELDS";
}
jsonTabs.forEach((tab) => tab.addEventListener("click", () => displayJSON(tab.dataset.json)));
fetch("assets/json-example.json")
  .then((response) => {
    if (!response.ok) throw new Error("Report sample unavailable");
    return response.json();
  })
  .then((example) => {
    if (!example || !example.raw || typeof example.raw !== "object" || !example.compact || typeof example.compact !== "object" ||
        !Number.isFinite(example.rawMedian) || !Number.isFinite(example.compactMedian)) {
      throw new Error("JSON example has an invalid shape");
    }
    jsonExamples = example;
    $("#json-copy").disabled = false;
    $("#json-size").textContent = "RAW " + example.rawMedian.toLocaleString("en-US") + " tok  /  COMPACT " + example.compactMedian.toLocaleString("en-US") + " tok";
    displayJSON(jsonMode);
  })
  .catch(() => {
    $("#json-copy").disabled = true;
    $("#json-size").textContent = "JSON EXAMPLE UNAVAILABLE · USE THE FULL REPORT LINKS BELOW";
    $("#json-code code").textContent = "Could not load a valid JSON example. Use the full report links below.";
  });

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("Clipboard unavailable");
}

function bindCopy(button, getText, status, idleText) {
  let resetId = 0;
  button.addEventListener("click", async () => {
    try {
      await copyText(getText());
      button.textContent = "COPIED ✓";
      button.classList.add("is-copied");
      if (status) status.textContent = "COPIED TO CLIPBOARD";
    } catch {
      button.textContent = "SELECT TEXT";
      if (status) status.textContent = "COPY NOT AVAILABLE";
    }
    window.clearTimeout(resetId);
    resetId = window.setTimeout(() => {
      button.textContent = idleText;
      button.classList.remove("is-copied");
      if (status) status.textContent = "READY";
    }, 1700);
  });
}
bindCopy($("#json-copy"), () => JSON.stringify(jsonExamples?.[jsonMode] ?? {}, null, 2), $("#copy-status"), "COPY JSON");

const profiles = {
  "game-prop": {
    layers: ["L0", "L1", "L2"],
    summary: "Small static props. Performance, scale and pivot checks.",
    limits: "50K TRI · 16 DRAWS · 32 MB VRAM · 20 m BOUNDS",
  },
  "playable-interior": {
    layers: ["L0", "L1", "L2", "L3", "L4"],
    summary: "Rooms and compact interiors. Full floor and agent walkability checks.",
    limits: "150K TRI · 80 DRAWS · 48 MB VRAM · 50 × 30 × 50 m",
  },
  "playable-level": {
    layers: ["L0", "L1", "L2", "L3", "L4"],
    summary: "Large streets, yards and multi-building levels. Full navigation checks.",
    limits: "350K TRI · 150 DRAWS · 128 MB VRAM · 120 × 80 × 120 m",
  },
  "smogport-slot-50x50": {
    layers: ["L0", "L1", "L2", "L3", "L4"],
    summary: "Smogport example-game contract. Requires gameplay markers and a connected route.",
    limits: "150K TRI · 80 DRAWS · 48 MB VRAM · 50 × 30 × 50 m · SPAWN / ZONE",
  },
};
function selectProfile(id) {
  const profile = profiles[id] || profiles["game-prop"];
  $$(".profile-option").forEach((button) => {
    const selected = button.dataset.profile === id;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  $("#profile-summary p").textContent = profile.summary;
  $("#profile-limits").textContent = profile.limits;
  $$(".layer-pills span").forEach((pill) => pill.classList.toggle("is-enabled", profile.layers.includes(pill.textContent)));
  $("#command-code code").textContent = "node dist/cli.js check ./scene.glb --profile " + id + " --out ./output";
}
$$(".profile-option").forEach((button) => button.addEventListener("click", () => selectProfile(button.dataset.profile)));
bindCopy($("#command-copy"), () => $("#command-code code").textContent, $("#command-status"), "COPY COMMAND");
bindCopy($("#install-copy"), () => $$("#install-commands > span").map((command) => command.textContent).join("\n"), $("#install-copy-status"), "COPY COMMANDS");

const benchmarkRows = [];
const benchmarkStatus = $("#benchmark-status");
const groupContainers = { A: $("#matrix-A"), B: $("#matrix-B") };
const groupSections = { A: $("#benchmark-group-A"), B: $("#benchmark-group-B") };
const tooltip = $("#bench-tooltip");
let activeTooltipCell = null;
const outcomeText = {
  reject: "KHRONOS PASS · WALKCHECK REJECT",
  l0: "STOPPED AT L0",
  invalid: "KHRONOS ERROR · WALKCHECK REJECT",
  warn: "KHRONOS PASS · WALKCHECK WARN",
  pass: "KHRONOS PASS · WALKCHECK PASS",
};

function detailValue(value, digits = 2) {
  return Number.isFinite(value) ? Number(value).toLocaleString("en-US", { maximumFractionDigits: digits }) : "—";
}

function showBenchmarkTooltip(row) {
  const cell = row.element;
  const nav = Number.isFinite(row.c) ? detailValue(row.c, 1) + "%" : "— / not measured";
  const verdict = row.v === "l0" ? "L0 STOP · " + (row.k ? "KHRONOS PASS" : "KHRONOS ERROR")
    : outcomeText[row.v] || row.v.toUpperCase();
  if (activeTooltipCell && activeTooltipCell !== cell) activeTooltipCell.removeAttribute("aria-describedby");
  activeTooltipCell = cell;
  $("#tooltip-name").textContent = row.f + " · GROUP " + row.g + " · " + row.p.toUpperCase();
  $("#tooltip-verdict").textContent = verdict;
  $("#tooltip-triangles").textContent = Number.isFinite(row.t) ? detailValue(row.t, 0) : "—";
  $("#tooltip-vram").textContent = Number.isFinite(row.m) ? detailValue(row.m) + " MB" : "—";
  $("#tooltip-nav").textContent = nav;
  $("#tooltip-rule").textContent = row.r || "No primary error rule recorded";
  $("#tooltip-verdict").style.color = row.v === "l0" || row.v === "warn" ? "var(--warn)" : row.v === "pass" ? "var(--pass)" : row.v === "invalid" ? "#aeb8bf" : "var(--reject)";
  tooltip.hidden = false;
  benchmarkStatus.textContent = row.f + " · GROUP " + row.g + " · " + row.p + " · " + verdict + " · " + (Number.isFinite(row.t) ? detailValue(row.t, 0) + " triangles" : "triangles not reported") + " · " + (Number.isFinite(row.m) ? detailValue(row.m) + " MB VRAM" : "VRAM not reported") + " · navmesh " + nav + " · " + (row.r || "no primary error rule recorded");
  cell.setAttribute("aria-describedby", "bench-tooltip");
}

function hideBenchmarkTooltip() {
  if (activeTooltipCell) activeTooltipCell.removeAttribute("aria-describedby");
  activeTooltipCell = null;
  tooltip.hidden = true;
}

function validateBenchmarkRows(rows) {
  const outcomes = new Set(["reject", "l0", "invalid", "warn", "pass"]);
  const numericFields = ["t", "m", "c"];
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("expected a non-empty array");
  rows.forEach((row, index) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("row " + (index + 1) + " is not an object");
    if (!new Set(["A", "B"]).has(row.g)) throw new Error("row " + (index + 1) + " has an unknown group");
    if (typeof row.f !== "string" || !row.f.trim()) throw new Error("row " + (index + 1) + " has no file name");
    if (typeof row.p !== "string" || !row.p.trim()) throw new Error("row " + (index + 1) + " has no profile");
    if (!outcomes.has(row.v)) throw new Error("row " + (index + 1) + " has an unknown verdict");
    if (typeof row.k !== "boolean") throw new Error("row " + (index + 1) + " has no validator result");
    if (typeof row.r !== "string") throw new Error("row " + (index + 1) + " has an invalid primary rule");
    for (const key of numericFields) {
      if (row[key] !== null && (!Number.isFinite(row[key]) || row[key] < 0 || (key === "c" && row[key] > 100))) {
        throw new Error("row " + (index + 1) + " has an invalid " + key + " value");
      }
    }
  });
  return rows;
}

function renderBenchmark(rows) {
  for (const group of ["A", "B"]) groupContainers[group].replaceChildren();
  benchmarkRows.length = 0;
  for (const source of rows) {
    const group = source.g;
    if (!groupContainers[group]) continue;
    const row = { ...source, element: null };
    const button = document.createElement("button");
    button.type = "button";
    button.className = "bench-cell";
    button.dataset.outcome = row.v;
    button.dataset.group = group;
    button.setAttribute("role", "gridcell");
    button.tabIndex = 0;
    button.setAttribute("aria-label", row.f + "; group " + group + "; profile " + row.p + "; " + (outcomeText[row.v] || row.v) + "; " +
      (Number.isFinite(row.t) ? detailValue(row.t, 0) + " triangles" : "triangle count not reported") + "; " +
      (Number.isFinite(row.m) ? detailValue(row.m) + " megabytes VRAM" : "VRAM not reported") + "; " +
      (Number.isFinite(row.c) ? detailValue(row.c, 1) + " percent connected navmesh" : "navmesh connectivity not reported") + "; primary finding " + (row.r || "none"));
    row.element = button;
    benchmarkRows.push(row);
    groupContainers[group].append(button);
    button.addEventListener("pointerenter", () => showBenchmarkTooltip(row));
    button.addEventListener("focus", () => showBenchmarkTooltip(row));
    button.addEventListener("pointerleave", () => {
      if (!button.matches(":focus") && activeTooltipCell === button) hideBenchmarkTooltip();
    });
    button.addEventListener("blur", () => {
      if (!button.matches(":hover") && activeTooltipCell === button) hideBenchmarkTooltip();
    });
  }
  for (const group of ["A", "B"]) {
    const count = benchmarkRows.filter((row) => row.g === group).length;
    $("#group-" + group + "-count").textContent = count + " FILES";
    groupSections[group].hidden = count === 0;
    const cells = $$("[role=gridcell]", groupContainers[group]);
    cells.forEach((cell, index) => { cell.tabIndex = index === 0 ? 0 : -1; });
  }
  const total = rows.length;
  const khronosPass = rows.filter((row) => row.k).length;
  const walkcheckReject = rows.filter((row) => row.v === "l0" || row.v === "reject" || row.v === "invalid").length;
  const l0Stops = rows.filter((row) => row.v === "l0").length;
  const percent = (count) => total ? ((count / total) * 100).toFixed(1) + "%" : "—";
  $("#stat-khronos").textContent = percent(khronosPass);
  $("#stat-khronos-count").textContent = khronosPass + " / " + total;
  $("#stat-reject").textContent = percent(walkcheckReject);
  $("#stat-reject-count").textContent = walkcheckReject + " / " + total;
  $("#stat-l0").textContent = percent(l0Stops);
  $("#stat-l0-count").textContent = l0Stops + " / " + total;
  $("#matrix-all-count").textContent = "ALL " + total;
  $("#benchmark-groups").setAttribute("aria-busy", "false");
  benchmarkStatus.textContent = "CELL DATA: " + benchmarkRows.length + " FILES · VALUES FROM COMMITTED BENCHMARK RAW JSON";
}

fetch("assets/benchmark-data.json")
  .then((response) => {
    if (!response.ok) throw new Error("Benchmark data unavailable");
    return response.json();
  })
  .then((rows) => renderBenchmark(validateBenchmarkRows(rows)))
  .catch((error) => {
    $("#benchmark-groups").setAttribute("aria-busy", "false");
    benchmarkStatus.textContent = "BENCHMARK DATA ERROR · " + (error?.message || "invalid response") + " · OPEN THE REPORT OR CSV";
  });

$$(".matrix-filter").forEach((filter) => {
  filter.addEventListener("click", () => {
    const selected = filter.dataset.filter;
    $$(".matrix-filter").forEach((button) => {
      const active = button === filter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const showA = selected === "all" || selected === "A";
    const showB = selected === "all" || selected === "B";
    groupSections.A.hidden = !showA || !groupSections.A.querySelector(".bench-cell");
    groupSections.B.hidden = !showB || !groupSections.B.querySelector(".bench-cell");
    $("#benchmark-group-C").hidden = selected !== "C";
    if (selected === "C") benchmarkStatus.textContent = "NO CLEAN-CONTROL FILES WERE INCLUDED IN THIS PUBLISHED 70-FILE RUN";
    else if (benchmarkRows.length) benchmarkStatus.textContent = "FILTER: " + (selected === "all" ? "ALL GROUPS" : "GROUP " + selected) + " · DATA FROM COMMITTED BENCHMARK RAW JSON";
  });
});

$$(".matrix-grid").forEach((grid) => {
  grid.addEventListener("keydown", (event) => {
    const cell = event.target.closest(".bench-cell");
    if (!cell) return;
    const cells = $$(".bench-cell", grid);
    const index = cells.indexOf(cell);
    const columns = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(" ").length);
    const target = event.key === "ArrowRight" ? index + 1
      : event.key === "ArrowLeft" ? index - 1
        : event.key === "ArrowDown" ? index + columns
          : event.key === "ArrowUp" ? index - columns
            : event.key === "Home" ? 0
              : event.key === "End" ? cells.length - 1 : -1;
    if (target >= 0) {
      event.preventDefault();
      const next = cells[Math.max(0, Math.min(cells.length - 1, target))];
      cells.forEach((item) => { item.tabIndex = item === next ? 0 : -1; });
      next.focus();
    }
  });
});

const cadQuery = window.matchMedia("(pointer: fine)");
$$(".cad-grid").forEach((surface) => {
  surface.addEventListener("pointermove", (event) => {
    if (!motionOn || !cadQuery.matches) return;
    const bounds = surface.getBoundingClientRect();
    surface.style.setProperty("--mx", ((event.clientX - bounds.left) / bounds.width * 100).toFixed(1) + "%");
    surface.style.setProperty("--my", ((event.clientY - bounds.top) / bounds.height * 100).toFixed(1) + "%");
  });
});

const sceneSpecs = {
  street: { title: "Blocked street slot", profile: "SMOGPORT-STREET-SLOT-50X50", verdict: "REJECT", status: "reject", target: [0, 0.8, 0], radius: 34, yaw: .82, pitch: .52, node: "CONNECTOR_EAST", start: [-14, 0, 0] },
  room: { title: "Tight doorway", profile: "PLAYABLE-INTERIOR", verdict: "REJECT", status: "reject", target: [0, 1.1, 0], radius: 15, yaw: .86, pitch: .55, node: "ZONE_BACK", start: [-4, 0, 2] },
  truck: { title: "Cesium milk truck", profile: "GAME-PROP", verdict: "PASS", status: "pass", target: [0, .8, 0], radius: 11, yaw: .72, pitch: .48, node: "ASSET_ROOT", start: [-2.7, 0, 1.5] },
};
const stage = $("#scene-viewport");
const canvas = $("#scene-canvas");
const splitInput = $("#split-range");
const splitCurtain = $("#split-curtain");
const splitHandle = $("#split-handle");
const inspectorToggle = $("#inspector-toggle");
let activeScene = "street";
let splitX = Number(splitInput.value) / 100;
let splitDragPointer = null;
let inspectEnabled = true;
let renderer = null;
let camera = null;
let baseScene = null;
let inspectScene = null;
let baseGroup = null;
let inspectGroup = null;
let wireMaterial = null;
let stageVisible = false;
let docVisible = !document.hidden;
let rafId = 0;
let lastFrame = 0;
let elapsed = 0;
let drawWidth = 0;
let drawHeight = 0;
let dragPointer = null;
let angle = 0;
let elevation = .5;
let cameraRadius = 34;
let raycaster = null;
let pointerNdc = null;
let groundPlane = null;
let sceneMaterials = [];
setMotion(motionOn, false);

function colorMaterial(color, roughness = .82) {
  const material = new THREE.MeshStandardMaterial({ color, roughness, metalness: .04 });
  sceneMaterials.push(material);
  return material;
}

function clearSceneGroup(group) {
  if (!group) return;
  const geometries = new Set();
  const materials = new Set();
  group.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    }
  });
  group.clear();
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

function addGeometry(geometry, material, position, scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  baseGroup.add(mesh);

  const edgeGeometry = new THREE.EdgesGeometry(geometry, 18);
  const edges = new THREE.LineSegments(edgeGeometry, wireMaterial);
  edges.position.copy(mesh.position);
  edges.scale.copy(mesh.scale);
  edges.rotation.copy(mesh.rotation);
  inspectGroup.add(edges);
  return mesh;
}

function addBox(width, height, depth, position, color, rotation = [0, 0, 0]) {
  return addGeometry(new THREE.BoxGeometry(width, height, depth), colorMaterial(color), position, [1, 1, 1], rotation);
}

function addFloor(width, depth, color = 0x303940) {
  const floor = addGeometry(new THREE.PlaneGeometry(width, depth), colorMaterial(color), [0, -.035, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  floor.material.side = THREE.DoubleSide;
  const grid = new THREE.GridHelper(Math.max(width, depth), Math.ceil(Math.max(width, depth) / 1), 0x38434b, 0x252d34);
  grid.position.y = .008;
  baseGroup.add(grid);
  const xrayGrid = new THREE.GridHelper(Math.max(width, depth), Math.ceil(Math.max(width, depth) / 1), 0x314251, 0x263542);
  xrayGrid.position.y = .012;
  inspectGroup.add(xrayGrid);
}

function addWalkableTile(width, depth, position) {
  const geometry = new THREE.PlaneGeometry(width, depth, Math.max(1, Math.round(width / 1.4)), Math.max(1, Math.round(depth / 1.4)));
  const fill = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: 0x2370e8, transparent: true, opacity: .31, side: THREE.DoubleSide, depthWrite: false,
  }));
  fill.rotation.x = -Math.PI / 2;
  fill.position.set(position[0], position[1], position[2]);
  inspectGroup.add(fill);
  const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 10), new THREE.LineBasicMaterial({
    color: 0x45c8e8, transparent: true, opacity: .76,
  }));
  lines.rotation.copy(fill.rotation);
  lines.position.copy(fill.position);
  inspectGroup.add(lines);
}

function addIssueMarker(position, labelColor = 0xff4d4d, size = .2) {
  const material = new THREE.MeshBasicMaterial({ color: labelColor });
  const point = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 8), material);
  point.position.set(position[0], position[1], position[2]);
  inspectGroup.add(point);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: labelColor, wireframe: true });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(size * 1.6, .025, 4, 18), ringMaterial);
  ring.rotation.x = Math.PI / 2;
  ring.position.copy(point.position);
  inspectGroup.add(ring);
}

function makeStreet() {
  addFloor(40, 34, 0x27323a);
  for (let z = -13; z <= 13; z += 8) {
    addBox(7, 3.8 + (Math.abs(z) % 3), 5, [-15, 1.9, z], 0x59636a);
    addBox(7, 2.7 + (Math.abs(z) % 4), 5, [15, 1.35, z], 0x454f57);
    addBox(3.2, 1.2, 3.1, [-15, 4.5, z], 0x39454d);
  }
  addBox(.65, 2.8, 21, [0, 1.4, 0], 0x8e3938);
  addBox(40, .12, .5, [0, .09, 0], 0x6a7377);
  addWalkableTile(15, 25, [-9.7, .025, 0]);
  addWalkableTile(15, 25, [9.7, .025, 0]);
  addIssueMarker([10, .45, 0], 0xff4d4d, .24);
  addIssueMarker([-14, .35, 0], 0x22c98a, .17);
}

function makeRoom() {
  addFloor(13, 11, 0x303a40);
  const wall = 0x768088;
  addBox(13, 2.6, .24, [0, 1.3, -5.5], wall);
  addBox(13, 2.6, .24, [0, 1.3, 5.5], wall);
  addBox(.24, 2.6, 11, [-6.5, 1.3, 0], wall);
  addBox(.24, 2.6, 11, [6.5, 1.3, 0], wall);
  addBox(.28, 2.3, 4.675, [0, 1.15, -2.6625], 0x8d3e3a);
  addBox(.28, 2.3, 4.675, [0, 1.15, 2.6625], 0x8d3e3a);
  addBox(.45, .35, .65, [0, 2.42, 0], 0xd84945);
  addBox(2.1, .2, 1.2, [-3.9, .18, -2.7], 0x69757c);
  addBox(1.4, .45, .8, [4.1, .36, -3.2], 0x58646b);
  addWalkableTile(5, 7, [-3.3, .025, 1.8]);
  addWalkableTile(4.4, 7, [3.45, .025, 1.8]);
  addIssueMarker([.04, .4, 0], 0xff4d4d, .2);
  addIssueMarker([-4.7, .35, 2.4], 0x22c98a, .16);
}

function makeTruck() {
  addFloor(16, 16, 0x333b40);
  addBox(15, .12, 4.6, [0, .015, 0], 0x505b61);
  for (let x = -6; x <= 6; x += 2) addBox(.08, .015, .42, [x, .09, 0], 0xc3b37c);
  addBox(3.9, 2.65, 5.3, [0, 1.52, -.65], 0xd7d8d1);
  addBox(2.6, 2.25, 2.7, [0, 1.3, 3.25], 0x6d9ba4);
  addBox(2.28, .76, .07, [0, 1.85, 4.62], 0x33474e);
  addBox(3.2, .28, 1.1, [0, .48, 4.06], 0xc5c8c0);
  addBox(3.65, .25, 1.25, [0, .25, -.45], 0x9ca5a3);
  addBox(.42, .17, .08, [-.88, 1.1, 4.66], 0xf2e5ad);
  addBox(.42, .17, .08, [.88, 1.1, 4.66], 0xf2e5ad);
  const wheelMat = colorMaterial(0x171b1e, .98);
  for (const x of [-2.05, 2.05]) {
    for (const z of [-2.25, 2.9]) {
      addGeometry(new THREE.CylinderGeometry(.63, .63, .34, 12), wheelMat, [x, .66, z], [1, 1, 1], [0, 0, Math.PI / 2]);
      addGeometry(new THREE.CylinderGeometry(.27, .27, .36, 10), colorMaterial(0x778389), [x * 1.035, .66, z], [1, 1, 1], [0, 0, Math.PI / 2]);
    }
  }
  addWalkableTile(11, 7, [0, .025, -.2]);
  addIssueMarker([-2.8, .35, 1.5], 0x22c98a, .16);
}

function setScene(id, reset = true) {
  if (!sceneSpecs[id]) return;
  activeScene = id;
  const spec = sceneSpecs[id];
  $$(".scene-tab").forEach((button) => {
    const selected = button.dataset.scene === id;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  $("#scene-index").textContent = (id === "street" ? "01" : id === "room" ? "02" : "03") + " / 03";
  $("#scene-profile").textContent = "PROFILE / " + spec.profile;
  $("#scene-verdict").textContent = spec.verdict;
  $("#scene-verdict").className = "verdict " + spec.status;
  $("#scene-node").textContent = "NODE / " + spec.node;
  stage.setAttribute("aria-label", "Interactive WebGL CAD scene: " + spec.title + ". Procedural proxy for a precomputed report. Drag to orbit; use the X-ray split control to compare shaded geometry and validation layers.");
  const fallback = $("#scene-fallback");
  fallback.dataset.scene = id;
  fallback.setAttribute("aria-label", "Static schematic CAD fallback for " + spec.title);
  if (baseGroup && inspectGroup) {
    clearSceneGroup(baseGroup);
    clearSceneGroup(inspectGroup);
    sceneMaterials = [];
    wireMaterial = new THREE.LineBasicMaterial({ color: 0xb9c9d2, transparent: true, opacity: .84 });
    if (id === "street") makeStreet();
    else if (id === "room") makeRoom();
    else makeTruck();
  }
  if (reset) {
    angle = spec.yaw;
    elevation = spec.pitch;
    cameraRadius = spec.radius;
  }
  $("#scene-coords").textContent = "X " + signed(spec.start[0]) + " · Y +0.10 · Z " + signed(spec.start[2]);
  renderScene();
  if (motionOn) startRenderLoop();
}

function signed(value) {
  return (value >= 0 ? "+" : "−") + Math.abs(value).toFixed(2);
}

function updateCamera() {
  if (!camera) return;
  const spec = sceneSpecs[activeScene];
  const horizontal = cameraRadius * Math.cos(elevation);
  camera.position.set(
    spec.target[0] + Math.sin(angle) * horizontal,
    spec.target[1] + cameraRadius * Math.sin(elevation),
    spec.target[2] + Math.cos(angle) * horizontal,
  );
  camera.lookAt(spec.target[0], spec.target[1], spec.target[2]);
}

function renderScene() {
  if (!renderer || !camera || drawWidth < 1 || drawHeight < 1) return;
  updateCamera();
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, drawWidth, drawHeight);
  renderer.clear(true, true, true);
  renderer.render(baseScene, camera);
  if (inspectEnabled) {
    const splitPixel = Math.max(1, Math.min(drawWidth - 1, Math.round(drawWidth * splitX)));
    renderer.setScissorTest(true);
    renderer.setScissor(splitPixel, 0, drawWidth - splitPixel, drawHeight);
    renderer.clearDepth();
    renderer.render(inspectScene, camera);
    renderer.setScissorTest(false);
  }
  renderer.setViewport(0, 0, drawWidth, drawHeight);
}

function resizeRenderer() {
  if (!renderer || !stage) return;
  const bounds = stage.getBoundingClientRect();
  drawWidth = Math.max(1, Math.round(bounds.width * Math.min(window.devicePixelRatio || 1, 1.6)));
  drawHeight = Math.max(1, Math.round(bounds.height * Math.min(window.devicePixelRatio || 1, 1.6)));
  renderer.setPixelRatio(1);
  renderer.setSize(drawWidth, drawHeight, false);
  camera.aspect = Math.max(.25, bounds.width / Math.max(1, bounds.height));
  camera.updateProjectionMatrix();
  renderScene();
}

function stopRenderLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
  lastFrame = 0;
}

function startRenderLoop() {
  if (!renderer || !motionOn || !stageVisible || !docVisible || rafId) return;
  lastFrame = 0;
  rafId = requestAnimationFrame(frame);
}

function frame(timestamp) {
  rafId = 0;
  if (!renderer || !motionOn || !stageVisible || !docVisible) return;
  const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0;
  lastFrame = timestamp;
  elapsed += delta;
  if (!dragPointer) {
    baseGroup.rotation.y = Math.sin(elapsed * .34) * .035;
    inspectGroup.rotation.y = baseGroup.rotation.y;
  }
  renderScene();
  rafId = requestAnimationFrame(frame);
}

function setSplit(value) {
  const numeric = Number(value);
  const percent = Number.isFinite(numeric) ? Math.max(0, Math.min(100, numeric)) : 54;
  splitX = percent / 100;
  splitInput.value = String(percent);
  splitInput.setAttribute("aria-valuetext", percent + " percent");
  splitHandle.setAttribute("aria-valuenow", String(percent));
  splitHandle.setAttribute("aria-valuetext", percent + " percent");
  splitCurtain.style.left = percent + "%";
  const stageWidth = stage.getBoundingClientRect().width;
  const inset = Math.min(10, stageWidth / 2);
  splitHandle.style.left = Math.max(inset, Math.min(stageWidth - inset, stageWidth * splitX)) + "px";
  renderScene();
}
splitInput.addEventListener("input", () => setSplit(splitInput.value));
setSplit(splitInput.value);
splitHandle.addEventListener("pointerdown", (event) => {
  if (!inspectEnabled || event.button > 0) return;
  event.preventDefault();
  event.stopPropagation();
  splitDragPointer = event.pointerId;
  splitHandle.classList.add("is-dragging");
  splitHandle.focus();
  splitHandle.setPointerCapture(event.pointerId);
});
splitHandle.addEventListener("pointermove", (event) => {
  if (splitDragPointer !== event.pointerId) return;
  const bounds = stage.getBoundingClientRect();
  setSplit(((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 100);
});
function releaseSplitPointer(event) {
  if (splitDragPointer !== event.pointerId) return;
  splitDragPointer = null;
  splitHandle.classList.remove("is-dragging");
}
splitHandle.addEventListener("pointerup", releaseSplitPointer);
splitHandle.addEventListener("pointercancel", releaseSplitPointer);
splitHandle.addEventListener("lostpointercapture", releaseSplitPointer);
splitHandle.addEventListener("keydown", (event) => {
  const step = event.shiftKey ? 10 : 1;
  const current = Number(splitInput.value);
  const next = event.key === "ArrowLeft" || event.key === "ArrowDown" ? current - step
    : event.key === "ArrowRight" || event.key === "ArrowUp" ? current + step
      : event.key === "Home" ? 0
        : event.key === "End" ? 100 : null;
  if (next === null) return;
  event.preventDefault();
  event.stopPropagation();
  setSplit(next);
});
inspectorToggle.addEventListener("click", () => {
  inspectEnabled = !inspectEnabled;
  inspectorToggle.setAttribute("aria-pressed", String(inspectEnabled));
  inspectorToggle.textContent = "INSPECTOR: " + (inspectEnabled ? "ON" : "OFF");
  splitInput.disabled = !inspectEnabled;
  splitCurtain.style.opacity = inspectEnabled ? "1" : ".3";
  splitHandle.style.opacity = inspectEnabled ? "1" : ".3";
  splitHandle.setAttribute("aria-disabled", String(!inspectEnabled));
  splitHandle.tabIndex = inspectEnabled ? 0 : -1;
  renderScene();
});
$$(".scene-tab").forEach((button) => button.addEventListener("click", () => setScene(button.dataset.scene)));
$("#scene-reset").addEventListener("click", () => setScene(activeScene));

stage.addEventListener("pointerdown", (event) => {
  if (!renderer || event.button > 0) return;
  dragPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  stage.setPointerCapture(event.pointerId);
  stage.style.cursor = "grabbing";
});
stage.addEventListener("pointermove", (event) => {
  if (splitDragPointer === event.pointerId) return;
  const bounds = stage.getBoundingClientRect();
  if (dragPointer && dragPointer.id === event.pointerId) {
    const dx = event.clientX - dragPointer.x;
    const dy = event.clientY - dragPointer.y;
    dragPointer.x = event.clientX;
    dragPointer.y = event.clientY;
    angle += dx * .008;
    elevation = Math.max(.16, Math.min(1.22, elevation + dy * .006));
    renderScene();
  } else if (renderer && raycaster && pointerNdc) {
    pointerNdc.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
    raycaster.setFromCamera(pointerNdc, camera);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hit)) {
      $("#scene-coords").textContent = "X " + signed(hit.x) + " · Y " + signed(Math.max(0, hit.y)) + " · Z " + signed(hit.z);
      const node = event.clientX / Math.max(1, bounds.width) > splitX ? sceneSpecs[activeScene].node : "STRUCTURE / SURFACE";
      $("#scene-node").textContent = "NODE / " + node;
    }
  }
});
function releasePointer(event) {
  if (dragPointer && dragPointer.id === event.pointerId) {
    dragPointer = null;
    stage.style.cursor = "";
    renderScene();
  }
}
stage.addEventListener("pointerup", releasePointer);
stage.addEventListener("pointercancel", releasePointer);
stage.addEventListener("lostpointercapture", releasePointer);
stage.addEventListener("wheel", (event) => {
  if (!renderer) return;
  event.preventDefault();
  cameraRadius = Math.max(sceneSpecs[activeScene].radius * .58, Math.min(sceneSpecs[activeScene].radius * 1.8, cameraRadius * Math.exp(event.deltaY * .001)));
  renderScene();
}, { passive: false });
stage.addEventListener("keydown", (event) => {
  let handled = true;
  if (event.key === "ArrowLeft") angle -= .12;
  else if (event.key === "ArrowRight") angle += .12;
  else if (event.key === "ArrowUp") elevation = Math.min(1.22, elevation + .08);
  else if (event.key === "ArrowDown") elevation = Math.max(.16, elevation - .08);
  else if (event.key === "+" || event.key === "=") cameraRadius *= .92;
  else if (event.key === "-") cameraRadius *= 1.08;
  else handled = false;
  if (handled) {
    event.preventDefault();
    renderScene();
  }
});

function initWebGL() {
  try {
    const context = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" });
    if (!context) {
      showSceneError("WebGL is unavailable. Showing the static CAD map.");
      return;
    }
    renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: false, powerPreference: "low-power" });
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x0b0d10, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.autoClear = false;
    baseScene = new THREE.Scene();
    baseScene.background = new THREE.Color(0x0b0d10);
    inspectScene = new THREE.Scene();
    inspectScene.background = null;
    const ambient = new THREE.HemisphereLight(0xe5f0f7, 0x24303a, 2.0);
    baseScene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
    keyLight.position.set(-7, 12, 9);
    baseScene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x80b9df, 1.15);
    fillLight.position.set(9, 5, -8);
    baseScene.add(fillLight);
    camera = new THREE.PerspectiveCamera(42, 1, .1, 240);
    raycaster = new THREE.Raycaster();
    pointerNdc = new THREE.Vector2();
    groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    baseGroup = new THREE.Group();
    inspectGroup = new THREE.Group();
    baseScene.add(baseGroup);
    inspectScene.add(inspectGroup);
    wireMaterial = new THREE.LineBasicMaterial({ color: 0xb9c9d2, transparent: true, opacity: .84 });
    stage.classList.add("webgl-ready");
    setScene(activeScene);
    resizeRenderer();
    const observer = new ResizeObserver(resizeRenderer);
    observer.observe(stage);
    const visibility = new IntersectionObserver((entries) => {
      stageVisible = entries[0]?.isIntersecting ?? false;
      if (stageVisible) startRenderLoop();
      else stopRenderLoop();
    }, { threshold: .02 });
    visibility.observe(stage);
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      stopRenderLoop();
      renderer = null;
      stage.classList.remove("webgl-ready");
      showSceneError("WebGL stopped. The static CAD map remains available.");
    });
    document.addEventListener("visibilitychange", () => {
      docVisible = !document.hidden;
      if (docVisible) startRenderLoop();
      else stopRenderLoop();
    });
    if (motionOn) startRenderLoop();
  } catch {
    renderer = null;
    stage.classList.remove("webgl-ready");
    showSceneError("WebGL is unavailable. Showing the static CAD map.");
  }
}

function showSceneError(message) {
  const error = $("#scene-error");
  error.textContent = message;
  error.hidden = false;
}

function onResize() {
  if (renderer) resizeRenderer();
}
window.addEventListener("resize", onResize, { passive: true });

if (typeof WebGLRenderingContext === "undefined" && typeof WebGL2RenderingContext === "undefined") {
  showSceneError("WebGL is unavailable. Showing the static CAD map.");
} else {
  import("three")
    .then((threeModule) => {
      THREE = threeModule;
      initWebGL();
    })
    .catch(() => {
      showSceneError("The local Three.js module did not load. The interactive CAD map remains available.");
    });
}
