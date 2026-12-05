# Walkcheck repair report

- Verdict: REJECT
- Source: `low_poly_building.glb`
- Source SHA-256: `19814beff7f5e8ef9ec797035fe4d87b874a6423f42a6d2eb6a48d6cdf642e41`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 4664
- Draw calls: 297
- Estimated VRAM (MiB): 3.2
- Walkable area (%): 85.21
- Floor openings: 0
- Navigation mesh polygons: 9
- Largest texture (px): 512
- Scene bounds size (m): `[5.44,6.35,6.95]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 85.21
- Navigation mesh polygons: 9
- Input triangles: 3152

## Findings (11)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `297`
- Limit: `80`
- Targets: `{"nodeNames":["pCube37_Trim_detail_0","pCube34_Trim_detail_0","pCube35_Trim_detail_0","pCube36_Trim_detail_0","pCube38_Trim_detail_0"],"materialNames":["Trim_detail","Window_B","Window_N","Window_onning","Flower_Box_1","Flower_Box_2","Stair","Trim","Air_condi","Door_texture"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: pCube37\_Trim\_detail\_0 \(15 primitives\), pCube34\_Trim\_detail\_0 \(14 primitives\), pCube35\_Trim\_detail\_0 \(14 primitives\), pCube36\_Trim\_detail\_0 \(14 primitives\), pCube38\_Trim\_detail\_0 \(14 primitives\). Top materials by primitive count: Trim\_detail \(138\), Window\_B \(58\), Window\_N \(35\), Window\_onning \(20\), Flower\_Box\_1 \(16\). Merge enough groups to save at least 217 draw calls.
- Original finding index: 0

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[0.5076527253450088,5.785928409160579,-1.0168297746863724]`
- Targets: `{"nodeNames":["pCube31","pCube31_Trim_0","pCube31_Roof1_0"]}`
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

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `334.328`
- Limit: `10`
- Targets: `{"nodeNames":["pCube2_Walls_0","pCube15_Walls_0","pCube29_Trim_0","pCube30_Trim_0","pCube31_Roof1_0"],"materialNames":["Walls","Trim","Roof1"]}`
- Finding:
> Double-sided surfaces total 334.328 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 4

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `91`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 17.76 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.09,5.82,-1.06]`
- Targets: `{"nodeNames":["pCube11_Window_B_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 17.76 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 8.76 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.6,2.35,1.87]`
- Targets: `{"nodeNames":["pCube41_Trim_detail_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 8.76 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 0.96 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.08,2.52,1.25]`
- Targets: `{"nodeNames":["pCube36_Trim_detail_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 0.96 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 0.96 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.99,2.53,1.25]`
- Targets: `{"nodeNames":["pCube34_Trim_detail_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 0.96 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `1 connected walkable component`
- Position (meters): `[-0.07169225282092995,5.7859284091605785,-1.09434069171694]`
- Targets: `{"nodeNames":["pCube31","pCube31_Trim_0","pCube31_Roof1_0"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-0.07, 5.79, -1.09\] \(13.19 m²\) and \[0.02, 2.23, 2.24\] \(2.29 m²\), approximately 4.87 m apart
- Original finding index: 10
