# Walkcheck repair report

- Verdict: REJECT
- Source: `optimized.glb`
- Source SHA-256: `61bca052b8a44fc8e34a90456d16ec0d34d8f8ad8cd6f4d13253acc6253ec7a8`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 4664
- Draw calls: 297
- Estimated VRAM (MiB): 2.9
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

## Findings (7)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `297`
- Limit: `80`
- Targets: `{"nodeNames":["(unnamed mesh node)"],"materialNames":["Trim_detail","Window_B","Window_N","Window_onning","Flower_Box_1","Flower_Box_2","Stair","Trim","Air_condi","Door_texture"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: \(unnamed mesh node\) \(297 primitives\). Top materials by primitive count: Trim\_detail \(138\), Window\_B \(58\), Window\_N \(35\), Window\_onning \(20\), Flower\_Box\_1 \(16\). Merge enough groups to save at least 217 draw calls.
- Original finding index: 0

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `334.321`
- Limit: `2`
- Targets: `{"nodeNames":["(unnamed mesh node)"],"materialNames":["Foundation","Walls","Window_B","Flower_Box_1","Window_N","Flower_Box_2","Door_texture","Stair","Window_onning","Trim"]}`
- Finding:
> Double-sided surfaces total 334.321 m² of world-space area; doubled fragment work can hide inverted normals.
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
- Targets: `{"nodeNames":["(unnamed mesh node)"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 18 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 9.9 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.37,2.41,1.67]`
- Targets: `{"nodeNames":["(unnamed mesh node)"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 9.9 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 1.05 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[1.04,2.52,1.21]`
- Targets: `{"nodeNames":["(unnamed mesh node)"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 1.05 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `1 connected walkable component`
- Position (meters): `[-0.011410977868919996,5.785976015217604,-0.9241803763112226]`
- Targets: `{"nodeNames":["pCube31","pCube31_Trim_0","pCube31_Roof1_0"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected. Nearest component centers: \[-0.01, 5.79, -0.92\] \(11.29 m²\) and \[-0.14, 2.29, 2.2\] \(1.91 m²\), approximately 4.69 m apart
- Original finding index: 6
