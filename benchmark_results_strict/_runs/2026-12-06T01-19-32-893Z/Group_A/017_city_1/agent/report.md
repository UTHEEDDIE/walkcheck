# Walkcheck repair report

- Verdict: REJECT
- Source: `city (1).glb`
- Source SHA-256: `fcaf2e271ad80e932245eb072ac4adc9f9f757d018451522c6a2f376d1bcf6e1`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 409394
- Draw calls: 372
- Estimated VRAM (MiB): 152.34
- Walkable area (%): 86.83
- Floor openings: 1
- Navigation mesh polygons: 605
- Largest texture (px): 2048
- Scene bounds size (m): `[65.4,20.45,51.82]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 86.83
- Navigation mesh polygons: 605
- Input triangles: 409394

## Findings (17)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `409394`
- Limit: `150000`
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
- Limit: `80`
- Targets: `{"nodeNames":["Object_100","Object_1002","Object_1004","Object_1010","Object_1012"],"materialNames":["01_-_Default_44","01_-_Default_20","01_-_Default_22","01_-_Default_15","01_-_Default_21","01_-_Default_52","01_-_Default_46","01_-_Default_47","01_-_Default_25","01_-_Default_41"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_100 \(1 primitives\), Object\_1002 \(1 primitives\), Object\_1004 \(1 primitives\), Object\_1010 \(1 primitives\), Object\_1012 \(1 primitives\). Top materials by primitive count: 01\_-\_Default\_44 \(63\), 01\_-\_Default\_20 \(59\), 01\_-\_Default\_22 \(23\), 01\_-\_Default\_15 \(20\), 01\_-\_Default\_21 \(17\). Merge enough groups to save at least 292 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `152.3356`
- Limit: `48`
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

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `65.3958`
- Limit: `50`
- Targets: `{"nodeNames":["Object_140","Object_596","Object_594"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `51.8189`
- Limit: `50`
- Targets: `{"nodeNames":["Object_140","Object_596","Object_594"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 4

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.5`
- Limit: `0`
- Position (meters): `[0.16,0.14,-24.71]`
- Targets: `{"nodeNames":["Object_85"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 5

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[5.597744778168679,0.07183144493225652,15.747305597064233]`
- Targets: `{"nodeNames":["White_179_537","White_179_217_0_536","Object_782"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 6

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 7

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 8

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
- Original finding index: 9

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.3282`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.3282 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.3282 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `82 edge(s); 158.16 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[18.29,9.63,14.62]`
- Targets: `{"nodeNames":["Object_1018"]}`
- Finding:
> Found 82 unguarded edge segment\(s\) on an elevated walkable surface, 158.16 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `87 edge(s); 157.44 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[18.29,9.63,-4.98]`
- Targets: `{"nodeNames":["Object_1018"]}`
- Finding:
> Found 87 unguarded edge segment\(s\) on an elevated walkable surface, 157.44 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `75 edge(s); 135.96 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[18.31,9.63,5.13]`
- Targets: `{"nodeNames":["Object_1018"]}`
- Finding:
> Found 75 unguarded edge segment\(s\) on an elevated walkable surface, 135.96 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 13

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `34 edge(s); 65.88 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[18.32,9.63,-11.84]`
- Targets: `{"nodeNames":["Object_1018"]}`
- Finding:
> Found 34 unguarded edge segment\(s\) on an elevated walkable surface, 65.88 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 14

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `20 edge(s); 45.24 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[20.7,9.97,14.45]`
- Targets: `{"nodeNames":["Object_1018"]}`
- Finding:
> Found 20 unguarded edge segment\(s\) on an elevated walkable surface, 45.24 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 15

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `27`
- Limit: `1 connected walkable component`
- Position (meters): `[-17.54225522183132,13.171831444932259,19.627305597064243]`
- Targets: `{"nodeNames":["Object_3.005_658","Object_910","Group006_260"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-17.54, 13.17, 19.63\] \(7.26 m²\) and \[-17.54, 15.27, 19.63\] \(7.26 m²\), approximately 2.1 m apart
- Original finding index: 16
