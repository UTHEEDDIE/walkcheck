# Walkcheck repair report

- Verdict: REJECT
- Source: `car_scene.glb`
- Source SHA-256: `037df368cfa4d3d16ba3863559151c581ca35638e01079e2f587e85d2dab8eab`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 56422
- Draw calls: 47
- Estimated VRAM (MiB): 52.53
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 2048
- Scene bounds size (m): `[458.22,382.8,450.72]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (10)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `56422`
- Limit: `50000`
- Targets: `{"nodeNames":["car_body_body_0","vintage_lantern_7_lantern_wall_base_1_0","interior_01_interior_0","vintage_lantern_glass_7_lantern_wall_glass_1_0","vintage_lantern_7_base_lantern_wall_base_2_0"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: car\_body\_body\_0 \(12,332 tris\), vintage\_lantern\_7\_lantern\_wall\_base\_1\_0 \(6,176 tris\), interior\_01\_interior\_0 \(5,422 tris\), vintage\_lantern\_glass\_7\_lantern\_wall\_glass\_1\_0 \(3,120 tris\), vintage\_lantern\_7\_base\_lantern\_wall\_base\_2\_0 \(2,810 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `47`
- Limit: `16`
- Targets: `{"nodeNames":["back_door_body_0","bottom_body_0","car_body_body_0","car_body_glass_0","car_body_rubber_0"],"materialNames":["body","lights","wheels","glass","interior","rubber","chest","chrome","lantern_wall_base_1","lantern_wall_base_2"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: back\_door\_body\_0 \(1 primitives\), bottom\_body\_0 \(1 primitives\), car\_body\_body\_0 \(1 primitives\), car\_body\_glass\_0 \(1 primitives\), car\_body\_rubber\_0 \(1 primitives\). Top materials by primitive count: body \(14\), lights \(6\), wheels \(6\), glass \(5\), interior \(4\). Merge enough groups to save at least 31 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `52.5322`
- Limit: `32`
- Targets: `{"textureNames":["Texture 1 [texture 0] 2048x2048 21.28 MiB","Texture 2 [texture 1] 2048x2048 21.28 MiB","Texture 3 [texture 2] 2048x2048 21.28 MiB","Texture 17 [texture 16] 2048x2048 21.28 MiB","Texture 18 [texture 17] 2048x2048 21.28 MiB"],"nodeNames":["car_body_body_0","vintage_lantern_7_lantern_wall_base_1_0","interior_01_interior_0","vintage_lantern_glass_7_lantern_wall_glass_1_0","vintage_lantern_7_base_lantern_wall_base_2_0"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 1 \[texture 0\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 2 \[texture 1\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 3 \[texture 2\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 17 \[texture 16\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 18 \[texture 17\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 2

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `458.2202`
- Limit: `20`
- Targets: `{"nodeNames":["shadowplane_shadow_0","number_plate_number_0","car_body_body_0","bottom_body_0","car_body_rubber_0"],"nodeBounds":[{"name":"shadowplane_shadow_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/shadowplane/shadowplane_shadow_0","min":[-190.26,0,-136.87],"max":[267.96,0,138.1],"position":[38.85,0,0.61],"size":[458.22,0,274.97]},{"name":"number_plate_number_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/number_plate/number_plate_number_0","min":[-123.19,24.4,-11.11],"max":[204.95,61.34,11.11],"position":[40.88,42.87,0],"size":[328.14,36.94,22.23]},{"name":"car_body_body_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/car_body/car_body_body_0","min":[-121.24,16.26,-73.43],"max":[202.26,132.69,73.43],"position":[40.51,74.48,0],"size":[323.5,116.43,146.87]},{"name":"bottom_body_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/bottom/bottom_body_0","min":[-114.73,12.79,-71.28],"max":[199.49,59.69,71.29],"position":[42.38,36.24,0],"size":[314.22,46.9,142.57]},{"name":"car_body_rubber_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/car_body/car_body_rubber_0","min":[-36.11,5.16,-71.46],"max":[193.77,120.5,71.46],"position":[78.83,62.83,0],"size":[229.88,115.34,142.92]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: shadowplane\_shadow\_0 \(458.22 m, bbox \[-190.26, 0, -136.87\]–\[267.96, 0, 138.1\]\), number\_plate\_number\_0 \(328.14 m, bbox \[-123.19, 24.4, -11.11\]–\[204.95, 61.34, 11.11\]\), car\_body\_body\_0 \(323.5 m, bbox \[-121.24, 16.26, -73.43\]–\[202.26, 132.69, 73.43\]\), bottom\_body\_0 \(314.22 m, bbox \[-114.73, 12.79, -71.28\]–\[199.49, 59.69, 71.29\]\), car\_body\_rubber\_0 \(229.88 m, bbox \[-36.11, 5.16, -71.46\]–\[193.77, 120.5, 71.46\]\).
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `382.7972`
- Limit: `20`
- Targets: `{"nodeNames":["vintage_lantern_7_base_lantern_wall_base_2_0","vintage_lantern_7_lantern_wall_base_1_0","car_body_body_0","car_body_rubber_0","interior_01_interior_0"],"nodeBounds":[{"name":"vintage_lantern_7_base_lantern_wall_base_2_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/vintage_lantern_7_base/vintage_la…","min":[27.38,-0.18,-305.6],"max":[82.12,336.12,-253.02],"position":[54.75,167.97,-279.31],"size":[54.75,336.3,52.58]},{"name":"vintage_lantern_7_lantern_wall_base_1_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/vintage_lantern_7_base/vintage_la…","min":[16.11,171.81,-312.63],"max":[93.9,382.62,-241.58],"position":[55,277.22,-277.1],"size":[77.79,210.81,71.05]},{"name":"car_body_body_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/car_body/car_body_body_0","min":[-121.24,16.26,-73.43],"max":[202.26,132.69,73.43],"position":[40.51,74.48,0],"size":[323.5,116.43,146.87]},{"name":"car_body_rubber_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/car_body/car_body_rubber_0","min":[-36.11,5.16,-71.46],"max":[193.77,120.5,71.46],"position":[78.83,62.83,0],"size":[229.88,115.34,142.92]},{"name":"interior_01_interior_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/interior_01/interior_01_interior_0","min":[-53.05,19.82,-71.46],"max":[160.32,126.15,71.46],"position":[53.63,72.99,0],"size":[213.37,106.33,142.92]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: vintage\_lantern\_7\_base\_lantern\_wall\_base\_2\_0 \(336.3 m, bbox \[27.38, -0.18, -305.6\]–\[82.12, 336.12, -253.02\]\), vintage\_lantern\_7\_lantern\_wall\_base\_1\_0 \(210.81 m, bbox \[16.11, 171.81, -312.63\]–\[93.9, 382.62, -241.58\]\), car\_body\_body\_0 \(116.43 m, bbox \[-121.24, 16.26, -73.43\]–\[202.26, 132.69, 73.43\]\), car\_body\_rubber\_0 \(115.34 m, bbox \[-36.11, 5.16, -71.46\]–\[193.77, 120.5, 71.46\]\), interior\_01\_interior\_0 \(106.33 m, bbox \[-53.05, 19.82, -71.46\]–\[160.32, 126.15, 71.46\]\).
- Original finding index: 4

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `450.7233`
- Limit: `20`
- Targets: `{"nodeNames":["shadowplane_shadow_0","car_body_body_0","car_body_rubber_0","interior_01_interior_0","bottom_body_0"],"nodeBounds":[{"name":"shadowplane_shadow_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/shadowplane/shadowplane_shadow_0","min":[-190.26,0,-136.87],"max":[267.96,0,138.1],"position":[38.85,0,0.61],"size":[458.22,0,274.97]},{"name":"car_body_body_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/car_body/car_body_body_0","min":[-121.24,16.26,-73.43],"max":[202.26,132.69,73.43],"position":[40.51,74.48,0],"size":[323.5,116.43,146.87]},{"name":"car_body_rubber_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/car_body/car_body_rubber_0","min":[-36.11,5.16,-71.46],"max":[193.77,120.5,71.46],"position":[78.83,62.83,0],"size":[229.88,115.34,142.92]},{"name":"interior_01_interior_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/interior_01/interior_01_interior_0","min":[-53.05,19.82,-71.46],"max":[160.32,126.15,71.46],"position":[53.63,72.99,0],"size":[213.37,106.33,142.92]},{"name":"bottom_body_0","path":"Sketchfab_model/ce42c112d4f74831a27fa0988898bb39.fbx/RootNode/bottom/bottom_body_0","min":[-114.73,12.79,-71.28],"max":[199.49,59.69,71.29],"position":[42.38,36.24,0],"size":[314.22,46.9,142.57]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: shadowplane\_shadow\_0 \(274.97 m, bbox \[-190.26, 0, -136.87\]–\[267.96, 0, 138.1\]\), car\_body\_body\_0 \(146.87 m, bbox \[-121.24, 16.26, -73.43\]–\[202.26, 132.69, 73.43\]\), car\_body\_rubber\_0 \(142.92 m, bbox \[-36.11, 5.16, -71.46\]–\[193.77, 120.5, 71.46\]\), interior\_01\_interior\_0 \(142.92 m, bbox \[-53.05, 19.82, -71.46\]–\[160.32, 126.15, 71.46\]\), bottom\_body\_0 \(142.57 m, bbox \[-114.73, 12.79, -71.28\]–\[199.49, 59.69, 71.29\]\).
- Original finding index: 5

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `2`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["car_body_glass_0","vintage_lantern_glass_7_lantern_wall_glass_1_0"],"materialNames":["glass","lantern_wall_glass_1"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 6

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `577307.6384`
- Limit: `2`
- Targets: `{"nodeNames":["interior_01_interior_0","shadowplane_shadow_0","bottom_body_0","car_body_body_0","car_body_glass_0","vintage_lantern_7_lantern_wall_base_1_0","vintage_lantern_7_base_lantern_wall_base_2_0","hood_body_0","back_door_body_0","door_right_interior_0"],"materialNames":["interior","shadow","body","glass","lantern_wall_base_1","lantern_wall_base_2","chest","wheels","lantern_wall_glass_1","rubber"]}`
- Finding:
> Double-sided surfaces total 577307.6384 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 7

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.1788`
- Limit: `0.05`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.1788 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.1788 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 8

### [WARN] `L2_DETACHED_CLUSTERS`

- Layer: `L2`
- Agent: `—`
- Measured: `1`
- Limit: `≤ 5% of scene triangles and ≤ 5 detached mesh instances`
- Position (meters): `[55,191.22,-277.1]`
- Targets: `{"nodeNames":["vintage_lantern_7_base_lantern_wall_base_2_0","vintage_lantern_7_lantern_wall_base_1_0","vintage_lantern_glass_7_lantern_wall_glass_1_0"]}`
- Finding:
> Detected 1 spatially detached geometry cluster\(s\); the scene may include an asset kit or forgotten objects placed aside.
- Suggested fix:
> Main cluster: 44 instance\(s\) / 44,316 triangles at \[38.85, 85.01, 0.61\]. Detached clusters: 3 instance\(s\) / 12,106 triangles at \[55, 191.22, -277.1\] \(21.46% of scene triangles\).
- Original finding index: 9
