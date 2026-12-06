# Walkcheck repair report

- Verdict: REJECT
- Source: `low_poly_classical_new_york_city_homes.glb`
- Source SHA-256: `c60035768a399e43eaf8387b04af9cfee904cc96ff920605d0227d1ff88e0f90`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 8146
- Draw calls: 6
- Estimated VRAM (MiB): 34.43
- Walkable area (%): 30.02
- Floor openings: 0
- Navigation mesh polygons: 412
- Largest texture (px): 2048
- Scene bounds size (m): `[187.77,103.79,112.58]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 30.02
- Navigation mesh polygons: 412
- Input triangles: 8146

## Findings (10)

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `187.769`
- Limit: `120`
- Targets: `{"nodeNames":["jg.004_Building1_0","jg.002_Construction_0","jg.003_Walls_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `103.7931`
- Limit: `80`
- Targets: `{"nodeNames":["jg.004_Building1_0","jg.001_Building3_0","jg.003_Walls_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `114720.766`
- Limit: `10`
- Targets: `{"nodeNames":["jg.005_Fence Trimsheet_0","jg.001_Building3_0","jg.002_Construction_0","jg.003_Walls_0","jg.004_Building1_0","jg.006_Building2_0"],"materialNames":["Fence_Trimsheet","Building3","Construction","Walls","Building1","Building2"]}`
- Finding:
> Double-sided surfaces total 114720.766 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 2

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `0.999`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.999 m above Y = 0.
- Suggested fix:
> Suggested root offset: translate root by -0.999 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 266.1 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[94.55,86.45,-114.53]`
- Targets: `{"nodeNames":["jg.004_Building1_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 266.1 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `5 edge(s); 172.5 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[25.02,30.28,-65.57]`
- Targets: `{"nodeNames":["jg.004_Building1_0"]}`
- Finding:
> Found 5 unguarded edge segment\(s\) on an elevated walkable surface, 172.5 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `7 edge(s); 162 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-9.27,38.85,-72.08]`
- Targets: `{"nodeNames":["jg.004_Building1_0"]}`
- Finding:
> Found 7 unguarded edge segment\(s\) on an elevated walkable surface, 162 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 90 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[53.87,84.28,-88.32]`
- Targets: `{"nodeNames":["jg.006_Building2_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 90 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 83.1 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[59.23,75.79,-72.41]`
- Targets: `{"nodeNames":["jg.006_Building2_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 83.1 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `39`
- Limit: `1 connected walkable component`
- Position (meters): `[25.030164811756546,3.8989513831308162,-55.62302987446675]`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[25.03, 3.9, -55.62\] \(8.1 m²\) and \[24.96, 2.5, -53.67\] \(3.1 m²\), approximately 2.4 m apart
- Original finding index: 9
