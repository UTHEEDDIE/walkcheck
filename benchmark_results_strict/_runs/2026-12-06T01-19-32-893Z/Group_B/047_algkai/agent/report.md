# Walkcheck repair report

- Verdict: REJECT
- Source: `algkai.glb`
- Source SHA-256: `e9d9cc85bc4b0532819a7e5858e982f45c6b3aff4195e37b2e01a0342ab8fd8e`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 14156
- Draw calls: 331
- Estimated VRAM (MiB): 3.78
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 512
- Scene bounds size (m): `[200,3.65,200]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 0
- Navigation mesh polygons: 0
- Input triangles: 9528

## Findings (8)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `331`
- Limit: `80`
- Targets: `{"nodeNames":["amber under-counter light","back bar backing","back bar lower cabinet","black straw 0","black straw 1"],"materialNames":["ivy foliage","dark stained walnut","aged brass","aged cream paper","amber spirit glass","matte charcoal","clear glass","aged dark walnut","warm luminous amber","green bottle glass"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: amber under-counter light \(1 primitives\), back bar backing \(1 primitives\), back bar lower cabinet \(1 primitives\), black straw 0 \(1 primitives\), black straw 1 \(1 primitives\). Top materials by primitive count: ivy foliage \(116\), dark stained walnut \(81\), aged brass \(35\), aged cream paper \(27\), amber spirit glass \(20\). Merge enough groups to save at least 251 draw calls.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `200`
- Limit: `50`
- Targets: `{"nodeNames":["matte floor","counter top slab","counter lower plinth"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `200`
- Limit: `50`
- Targets: `{"nodeNames":["matte floor","counter top slab","counter lower plinth"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2778889`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 3

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2778889`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 4

### [WARN] `L1_ORPHAN_RESOURCE`

- Layer: `L1`
- Agent: `—`
- Measured: `26`
- Limit: `0`
- Targets: `{"nodeNames":["mesh[4] front stile","mesh[5] front stile_1","mesh[6] front stile_2","mesh[7] front stile_3","mesh[9] recessed front panel","mesh[10] panel inset face","mesh[11] panel bottom rail","mesh[12] recessed front panel_1","mesh[13] panel inset face_1","mesh[14] panel bottom rail_1","mesh[15] recessed front panel_2","mesh[16] panel inset face_2","mesh[17] panel bottom rail_2","mesh[21] counter end inset","mesh[22] counter end panel","mesh[26] foot rail support","mesh[27] support collar","mesh[28] foot rail support_1","mesh[29] support collar_1","mesh[30] foot rail support_2","mesh[31] support collar_2","mesh[32] foot rail support_3","mesh[33] support collar_3","mesh[36] rail end finial","mesh[41] shelf upright","mesh[49] shelf brass lip"],"materialNames":[],"textureNames":[]}`
- Finding:
> Found 26 unused mesh\(es\), 0 unused material\(s\) and 0 unused texture\(s\) outside the active scene graph.
- Suggested fix:
> Run a prune pass before shipping; orphan resources inflate download size and GPU upload.
- Original finding index: 5

### [WARN] `L2_BOUNDS_OUTLIER`

- Layer: `L2`
- Agent: `—`
- Measured: `1`
- Limit: `0 nodes outside the compact geometry bounds`
- Position (meters): `[0,-0.05,-0.15]`
- Finding:
> A small amount of geometry expands the scene bounds away from the compact asset.
- Suggested fix:
> Review the listed nodes; distant cameras, background meshes, and accidental exports often cause this pattern.
>
> Nodes and coordinates: matte floor at \[0, -0.05, -0.15\] \(12 triangles\)
- Original finding index: 6

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `250`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 7
