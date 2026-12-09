# Walkcheck repair report

- Verdict: REJECT
- Source: `algkai.glb`
- Source SHA-256: `e9d9cc85bc4b0532819a7e5858e982f45c6b3aff4195e37b2e01a0342ab8fd8e`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 14156
- Draw calls: 331
- Estimated VRAM (MiB): 3.78
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 173
- Largest texture (px): 512
- Scene bounds size (m): `[200,3.65,200]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 100
- Navigation mesh polygons: 173
- Input triangles: 9528

## Findings (7)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `331`
- Limit: `150`
- Targets: `{"nodeNames":["amber under-counter light","back bar backing","back bar lower cabinet","black straw 0","black straw 1"],"materialNames":["ivy foliage","dark stained walnut","aged brass","aged cream paper","amber spirit glass","matte charcoal","clear glass","aged dark walnut","warm luminous amber","green bottle glass"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: amber under-counter light \(1 primitives\), back bar backing \(1 primitives\), back bar lower cabinet \(1 primitives\), black straw 0 \(1 primitives\), black straw 1 \(1 primitives\). Top materials by primitive count: ivy foliage \(116\), dark stained walnut \(81\), aged brass \(35\), aged cream paper \(27\), amber spirit glass \(20\). Merge enough groups to save at least 181 draw calls.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `200`
- Limit: `120`
- Targets: `{"nodeNames":["matte floor","counter top slab","counter lower plinth","counter carcass","counter top inlay"],"nodeBounds":[{"name":"matte floor","path":"matte floor","min":[-100,-0.1,-100.15],"max":[100,0,99.85],"position":[0,-0.05,-0.15],"size":[200,0.1,200]},{"name":"counter top slab","path":"counter top slab","min":[-1.71,1.04,-0.61],"max":[1.71,1.2,0.61],"position":[0,1.12,0],"size":[3.42,0.16,1.22]},{"name":"counter lower plinth","path":"counter lower plinth","min":[-1.64,-0.02,-0.56],"max":[1.64,0.11,0.56],"position":[0,0.04,0],"size":[3.28,0.13,1.13]},{"name":"counter carcass","path":"counter carcass","min":[-1.62,0.05,-0.54],"max":[1.63,1.07,0.54],"position":[0,0.56,0],"size":[3.25,1.02,1.08]},{"name":"counter top inlay","path":"counter top inlay","min":[-1.62,1.2,-0.52],"max":[1.63,1.21,0.52],"position":[0,1.2,0],"size":[3.25,0.01,1.05]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: matte floor \(200 m, bbox \[-100, -0.1, -100.15\]–\[100, 0, 99.85\]\), counter top slab \(3.42 m, bbox \[-1.71, 1.04, -0.61\]–\[1.71, 1.2, 0.61\]\), counter lower plinth \(3.28 m, bbox \[-1.64, -0.02, -0.56\]–\[1.64, 0.11, 0.56\]\), counter carcass \(3.25 m, bbox \[-1.62, 0.05, -0.54\]–\[1.63, 1.07, 0.54\]\), counter top inlay \(3.25 m, bbox \[-1.62, 1.2, -0.52\]–\[1.63, 1.21, 0.52\]\).
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `200`
- Limit: `120`
- Targets: `{"nodeNames":["matte floor","counter top slab","counter lower plinth","counter carcass","counter top inlay"],"nodeBounds":[{"name":"matte floor","path":"matte floor","min":[-100,-0.1,-100.15],"max":[100,0,99.85],"position":[0,-0.05,-0.15],"size":[200,0.1,200]},{"name":"counter top slab","path":"counter top slab","min":[-1.71,1.04,-0.61],"max":[1.71,1.2,0.61],"position":[0,1.12,0],"size":[3.42,0.16,1.22]},{"name":"counter lower plinth","path":"counter lower plinth","min":[-1.64,-0.02,-0.56],"max":[1.64,0.11,0.56],"position":[0,0.04,0],"size":[3.28,0.13,1.13]},{"name":"counter carcass","path":"counter carcass","min":[-1.62,0.05,-0.54],"max":[1.63,1.07,0.54],"position":[0,0.56,0],"size":[3.25,1.02,1.08]},{"name":"counter top inlay","path":"counter top inlay","min":[-1.62,1.2,-0.52],"max":[1.63,1.21,0.52],"position":[0,1.2,0],"size":[3.25,0.01,1.05]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: matte floor \(200 m, bbox \[-100, -0.1, -100.15\]–\[100, 0, 99.85\]\), counter top slab \(1.22 m, bbox \[-1.71, 1.04, -0.61\]–\[1.71, 1.2, 0.61\]\), counter lower plinth \(1.13 m, bbox \[-1.64, -0.02, -0.56\]–\[1.64, 0.11, 0.56\]\), counter carcass \(1.08 m, bbox \[-1.62, 0.05, -0.54\]–\[1.63, 1.07, 0.54\]\), counter top inlay \(1.05 m, bbox \[-1.62, 1.2, -0.52\]–\[1.63, 1.21, 0.52\]\).
- Original finding index: 2

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `444889`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 3

### [WARN] `L1_ORPHAN_RESOURCE`

- Layer: `L1`
- Agent: `—`
- Measured: `52`
- Limit: `0`
- Targets: `{"nodeNames":["mesh[4] front stile","mesh[5] front stile_1","mesh[6] front stile_2","mesh[7] front stile_3","mesh[9] recessed front panel","mesh[10] panel inset face","mesh[11] panel bottom rail","mesh[12] recessed front panel_1","mesh[13] panel inset face_1","mesh[14] panel bottom rail_1"],"materialNames":[],"textureNames":[],"resourceNames":["mesh[4] front stile","mesh[5] front stile_1","mesh[6] front stile_2","mesh[7] front stile_3","mesh[9] recessed front panel","mesh[10] panel inset face","mesh[11] panel bottom rail","mesh[12] recessed front panel_1","mesh[13] panel inset face_1","mesh[14] panel bottom rail_1","accessor[6] (unnamed accessor)","accessor[7] (unnamed accessor)","accessor[8] (unnamed accessor)","accessor[9] (unnamed accessor)","accessor[11] (unnamed accessor)","accessor[12] (unnamed accessor)","accessor[13] (unnamed accessor)","accessor[14] (unnamed accessor)","accessor[15] (unnamed accessor)","accessor[16] (unnamed accessor)"]}`
- Finding:
> Found 26 unused mesh\(es\), 0 unused material\(s\), 0 unused texture\(s\) and 26 unused accessor\(s\) outside the active scene graph.
- Suggested fix:
> Run a prune pass before shipping; orphan resources inflate download size and GPU upload.
- Original finding index: 4

### [WARN] `L2_BOUNDS_OUTLIER`

- Layer: `L2`
- Agent: `—`
- Measured: `1`
- Limit: `0 nodes outside the compact geometry bounds`
- Position (meters): `[0,-0.05,-0.15]`
- Targets: `{"nodeNames":["matte floor"],"nodeBounds":[{"name":"matte floor","path":"matte floor","min":[-100,-0.1,-100.15],"max":[100,0,99.85],"position":[0,-0.05,-0.15],"size":[200,0.1,200]}]}`
- Finding:
> A small amount of geometry expands the scene bounds away from the compact asset.
- Suggested fix:
> Review the listed nodes; distant cameras, background meshes, and accidental exports often cause this pattern. Nodes and coordinates: matte floor at \[0, -0.05, -0.15\] \(12 triangles\)
- Original finding index: 5

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `250`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 6
