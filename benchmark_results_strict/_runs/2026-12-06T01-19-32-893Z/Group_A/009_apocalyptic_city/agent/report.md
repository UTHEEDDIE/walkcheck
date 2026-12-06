# Walkcheck repair report

- Verdict: REJECT
- Source: `apocalyptic_city.glb`
- Source SHA-256: `b08daa17d2e4ea9e153adf496b63f2f7ffb94a97036799393d9eddb3f68fe6f1`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 23115
- Draw calls: 27
- Estimated VRAM (MiB): 85.53
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 4096
- Scene bounds size (m): `[7508.53,3767.2,4792.65]`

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
- Input triangles: 23115

## Findings (10)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `85.5286`
- Limit: `48`
- Targets: `{"textureNames":["Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 11 [texture 10] 2048x2048 21.28 MiB","Texture 12 [texture 11] 2048x2048 21.28 MiB","Texture 18 [texture 17] 2048x2048 21.28 MiB","Texture 19 [texture 18] 2048x2048 21.28 MiB"],"nodeNames":["Object_27","Object_25","Object_18","Object_19","Object_15"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 11 \[texture 10\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 12 \[texture 11\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 18 \[texture 17\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 19 \[texture 18\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 0

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 11 [texture 10] 2048x2048 21.28 MiB","Texture 12 [texture 11] 2048x2048 21.28 MiB","Texture 18 [texture 17] 2048x2048 21.28 MiB","Texture 19 [texture 18] 2048x2048 21.28 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 11 \[texture 10\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 12 \[texture 11\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 18 \[texture 17\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 19 \[texture 18\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 1

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `7508.53`
- Limit: `50`
- Targets: `{"nodeNames":["Object_13","Object_20","Object_5"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `3767.2028`
- Limit: `30`
- Targets: `{"nodeNames":["Object_13","Object_16","Object_27"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `4792.6465`
- Limit: `50`
- Targets: `{"nodeNames":["Object_13","Object_20","Object_19"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 4

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-68.1972`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 68.1972 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+68.1972 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 5

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2499063108`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 6

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2499063108`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 7

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `52211290.9915`
- Limit: `10`
- Targets: `{"nodeNames":["Object_2","Object_3","Object_4","Object_5","Object_6","Object_7","Object_8","Object_9","Object_10","Object_11"],"materialNames":["02___Default","02___Defaultff","02___Defaultffff","02___Defaultffffff","15___Defaultddd","16___Default","19___Defaultdffee","19___Defaultdffeegg","19___Defaultdffeegggg","Material__1276"]}`
- Finding:
> Double-sided surfaces total 52211290.9915 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 8

### [WARN] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `7508.53`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 9
