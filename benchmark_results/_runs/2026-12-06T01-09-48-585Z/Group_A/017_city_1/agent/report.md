# Walkcheck repair report

- Verdict: REJECT
- Source: `city (1).glb`
- Source SHA-256: `fcaf2e271ad80e932245eb072ac4adc9f9f757d018451522c6a2f376d1bcf6e1`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 409394
- Draw calls: 372
- Estimated VRAM (MiB): 152.34
- Walkable area (%): 90.45
- Floor openings: 0
- Navigation mesh polygons: 194
- Largest texture (px): 2048
- Scene bounds size (m): `[65.4,20.45,51.82]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 90.45
- Navigation mesh polygons: 194
- Input triangles: 409394

## Findings (10)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `409394`
- Limit: `350000`
- Targets: `{"nodeNames":["Object_1004","Object_1018","Object_895","Object_1002","Object_1016"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_1004 \(79,488 tris\), Object\_1018 \(79,488 tris\), Object\_895 \(79,488 tris\), Object\_1002 \(14,280 tris\), Object\_1016 \(14,280 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `372`
- Limit: `150`
- Targets: `{"nodeNames":["Object_100","Object_1002","Object_1004","Object_1010","Object_1012"],"materialNames":["01_-_Default_44","01_-_Default_20","01_-_Default_22","01_-_Default_15","01_-_Default_21","01_-_Default_52","01_-_Default_46","01_-_Default_47","01_-_Default_25","01_-_Default_41"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_100 \(1 primitives\), Object\_1002 \(1 primitives\), Object\_1004 \(1 primitives\), Object\_1010 \(1 primitives\), Object\_1012 \(1 primitives\). Top materials by primitive count: 01\_-\_Default\_44 \(63\), 01\_-\_Default\_20 \(59\), 01\_-\_Default\_22 \(23\), 01\_-\_Default\_15 \(20\), 01\_-\_Default\_21 \(17\). Merge enough groups to save at least 222 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `152.3356`
- Limit: `128`
- Targets: `{"textureNames":["Texture 15 [texture 14] 2048x2048 21.28 MiB","Texture 27 [texture 26] 2048x2048 21.28 MiB","Texture 28 [texture 27] 2048x2048 21.28 MiB","Texture 31 [texture 30] 2048x2048 21.28 MiB","Texture 32 [texture 31] 2048x2048 21.28 MiB"],"nodeNames":["Object_1004","Object_1018","Object_895","Object_1002","Object_1016"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 15 \[texture 14\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 27 \[texture 26\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 28 \[texture 27\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 31 \[texture 30\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 32 \[texture 31\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 2

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `21625.1571`
- Limit: `10`
- Targets: `{"nodeNames":["Object_11","Object_17","Object_21","Object_23","Object_33","Object_40","Object_46","Object_50","Object_52","Object_62"],"materialNames":["01_-_Default_1","01_-_Default_4","01_-_Default_6","01_-_Default_7","01_-_Default_12","01_-_Default_13","01_-_Default_15","01_-_Default_16","01_-_Default_17","01_-_Default_19"]}`
- Finding:
> Double-sided surfaces total 21625.1571 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `32 edge(s); 61.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[18.25,9.62,-5.11]`
- Targets: `{"nodeNames":["Object_1018"]}`
- Finding:
> Found 32 unguarded edge segment\(s\) on an elevated walkable surface, 61.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `34 edge(s); 60.3 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[18.27,9.63,5.43]`
- Targets: `{"nodeNames":["Object_1018"]}`
- Finding:
> Found 34 unguarded edge segment\(s\) on an elevated walkable surface, 60.3 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `31 edge(s); 51 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[18.26,9.63,14]`
- Targets: `{"nodeNames":["Object_1018"]}`
- Finding:
> Found 31 unguarded edge segment\(s\) on an elevated walkable surface, 51 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `4 edge(s); 41.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-16.52,16.08,16.01]`
- Targets: `{"nodeNames":["Object_1002"]}`
- Finding:
> Found 4 unguarded edge segment\(s\) on an elevated walkable surface, 41.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 27.9 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-17.78,14.16,-7.02]`
- Targets: `{"nodeNames":["Object_62"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 27.9 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `19`
- Limit: `1 connected walkable component`
- Position (meters): `[-17.12225522183132,13.171831444932257,-13.132694402935762]`
- Targets: `{"nodeNames":["Group010_280","Group011_285","Object_3_600"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-17.12, 13.17, -13.13\] \(4.32 m²\) and \[-17.12, 15.27, -13.13\] \(4.32 m²\), approximately 2.1 m apart
- Original finding index: 9
