# Walkcheck repair report

- Verdict: REJECT
- Source: `car_scene.glb`
- Source SHA-256: `037df368cfa4d3d16ba3863559151c581ca35638e01079e2f587e85d2dab8eab`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 56422
- Draw calls: 47
- Estimated VRAM (MiB): 52.53
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 2048
- Scene bounds size (m): `[458.22,382.8,450.72]`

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
- Input triangles: 56422

## Findings (9)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `52.5322`
- Limit: `48`
- Targets: `{"textureNames":["Texture 1 [texture 0] 2048x2048 21.28 MiB","Texture 2 [texture 1] 2048x2048 21.28 MiB","Texture 3 [texture 2] 2048x2048 21.28 MiB","Texture 17 [texture 16] 2048x2048 21.28 MiB","Texture 18 [texture 17] 2048x2048 21.28 MiB"],"nodeNames":["car_body_body_0","vintage_lantern_7_lantern_wall_base_1_0","interior_01_interior_0","vintage_lantern_glass_7_lantern_wall_glass_1_0","vintage_lantern_7_base_lantern_wall_base_2_0"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 2 \[texture 1\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 3 \[texture 2\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 17 \[texture 16\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 18 \[texture 17\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 0

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `458.2202`
- Limit: `50`
- Targets: `{"nodeNames":["shadowplane_shadow_0","number_plate_number_0","car_body_body_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `382.7972`
- Limit: `30`
- Targets: `{"nodeNames":["vintage_lantern_7_base_lantern_wall_base_2_0","vintage_lantern_7_lantern_wall_base_1_0","car_body_body_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `450.7233`
- Limit: `50`
- Targets: `{"nodeNames":["shadowplane_shadow_0","car_body_body_0","car_body_rubber_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 3

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `14347983`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 4

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `14347983`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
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
- Limit: `10`
- Targets: `{"nodeNames":["car_body_body_0","car_body_rubber_0","car_body_glass_0","door_left_body_0","door_left_rubber_0","door_left_interior_0","hood_body_0","rear_bumper_body_0","viper_01_body_0","viper_02_body_0"],"materialNames":["body","rubber","glass","interior","number","wheels","chrome","lights","chest","shadow"]}`
- Finding:
> Double-sided surfaces total 577307.6384 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 7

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
- Original finding index: 8
