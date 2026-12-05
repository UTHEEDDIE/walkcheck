# Walkcheck repair report

- Verdict: REJECT
- Source: `tavern_furniture.glb`
- Source SHA-256: `d4ea4591f13198ef1821bfe4a204993cebe37e03b3360132dca64d788a35ecd7`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 2700
- Draw calls: 225
- Estimated VRAM (MiB): 0.33
- Walkable area (%): 52
- Floor openings: 0
- Navigation mesh polygons: 6
- Largest texture (px): 256
- Scene bounds size (m): `[9.24,3.2,5.02]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 52
- Navigation mesh polygons: 6
- Input triangles: 2400

## Findings (10)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `225`
- Limit: `80`
- Targets: `{"nodeNames":["Object_101","Object_103","Object_106","Object_108","Object_11"],"materialNames":["material_5","material_1","material_0","material_10","material_9","material_12","material_4","material_2","material_3","material_6"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_101 \(1 primitives\), Object\_103 \(1 primitives\), Object\_106 \(1 primitives\), Object\_108 \(1 primitives\), Object\_11 \(1 primitives\). Top materials by primitive count: material\_5 \(44\), material\_1 \(34\), material\_0 \(30\), material\_10 \(30\), material\_9 \(23\). Merge enough groups to save at least 145 draw calls.
- Original finding index: 0

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-6.0735473047787005,1.3333333452542622,0.5975]`
- Targets: `{"nodeNames":["cube_230","Object_447","plate_231"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 1

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 2

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 3

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.54`
- Limit: `12`
- Position (meters): `[-5.852008843240239,1.3846153965363137,0.33903846153846157]`
- Finding:
> The total agent-valid navmesh area is only 0.54 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 4

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `25`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 12.48 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-4.33,1.2,1.02]`
- Targets: `{"nodeNames":["Object_148"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 12.48 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 7.32 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.07,0.94,0.21]`
- Targets: `{"nodeNames":["Object_352"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 7.32 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 1.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.07,0.87,-0.42]`
- Targets: `{"nodeNames":["Object_352"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 1.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 0.6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-4.93,1.69,-0.61]`
- Targets: `{"nodeNames":["Object_58"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 0.6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9
