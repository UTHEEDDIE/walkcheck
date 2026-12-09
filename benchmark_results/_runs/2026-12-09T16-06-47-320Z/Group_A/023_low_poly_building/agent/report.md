# Walkcheck repair report

- Verdict: REJECT
- Source: `low_poly_building.glb`
- Source SHA-256: `19814beff7f5e8ef9ec797035fe4d87b874a6423f42a6d2eb6a48d6cdf642e41`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 4664
- Draw calls: 297
- Estimated VRAM (MiB): 3.2
- Walkable area (%): 85.52
- Floor openings: 0
- Navigation mesh polygons: 6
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
- Walkable area (%): 85.52
- Navigation mesh polygons: 6
- Input triangles: 3152

## Findings (8)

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

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `334.328`
- Limit: `2`
- Targets: `{"nodeNames":["pCube15_Walls_0","pCube30_Trim_0","pCube7_Window_N_0","pCube3_Window_B_0","pCube11_Window_B_0","pCube29_Trim_0","pCube25_Window_B_0","pCube31_Roof1_0","pCube2_Walls_0","pCube26_Window_onning_0"],"materialNames":["Walls","Trim","Window_N","Window_B","Roof1","Window_onning","Flower_Box_2","Flower_Box_1","Foundation","Air_condi"]}`
- Finding:
> Double-sided surfaces total 334.328 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 1

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `91`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 2

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 18 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.14,5.82,-1.1]`
- Targets: `{"nodeNames":["pCube7_Window_N_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 18 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 8.85 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.55,2.35,1.88]`
- Targets: `{"nodeNames":["pCube41_Trim_detail_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 8.85 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 1.05 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[1.04,2.52,1.21]`
- Targets: `{"nodeNames":["pCube34_Trim_detail_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 1.05 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 1.05 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.01,2.52,1.26]`
- Targets: `{"nodeNames":["pCube36_Trim_detail_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 1.05 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `1 connected walkable component`
- Position (meters): `[-0.011391189126854401,5.785928408801557,-0.9241603491505781]`
- Targets: `{"nodeNames":["pCube31","pCube31_Trim_0","pCube31_Roof1_0"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected. Nearest component centers: \[-0.01, 5.79, -0.92\] \(11.29 m²\) and \[-0.14, 2.29, 2.2\] \(1.91 m²\), approximately 4.69 m apart
- Original finding index: 7
