# Walkcheck repair report

- Verdict: WARN
- Source: `low_poly_building.glb`
- Source SHA-256: `eb003ff21476ae4b9d7ac23d8e881ee51df28af94604e0a68dc0256367438318`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 4664
- Draw calls: 14
- Estimated VRAM (MiB): 3.18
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
- Input triangles: 4664

## Findings (5)

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `334.328`
- Limit: `10`
- Targets: `{"nodeNames":["Walls","Window_B","Flower_Box_1","Window_N","Window_onning","Trim","Roof1","Trim_detail"],"materialNames":["Walls","Window_B","Flower_Box_1","Window_N","Window_onning","Trim","Roof1","Trim_detail"]}`
- Finding:
> Double-sided surfaces total 334.328 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 0

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 18 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.14,5.82,-1.1]`
- Targets: `{"nodeNames":["Flower_Box_2"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 18 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 1

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 9.9 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.37,2.41,1.67]`
- Targets: `{"nodeNames":["Trim_detail"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 9.9 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 2

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 1.05 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[1.04,2.52,1.21]`
- Targets: `{"nodeNames":["Trim_detail"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 1.05 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 3

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `1 connected walkable component`
- Position (meters): `[-0.011391189126854401,5.785928408801557,-0.9241603491505781]`
- Targets: `{"nodeNames":["Sketchfab_model","ad75e3ecd97c48c4a7f1a2ac8950d749.fbx","Foundation"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-0.01, 5.79, -0.92\] \(11.29 m²\) and \[-0.14, 2.29, 2.2\] \(1.91 m²\), approximately 4.69 m apart
- Original finding index: 4
