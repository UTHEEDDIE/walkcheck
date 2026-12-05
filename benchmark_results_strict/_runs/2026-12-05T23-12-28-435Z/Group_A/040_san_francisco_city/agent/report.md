# Walkcheck repair report

- Verdict: REJECT
- Source: `san_francisco_city.glb`
- Source SHA-256: `fc21ce5b043b3d28d43f25400bec5a306f2b9235c5bd01043c68c23f595a6531`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 92578
- Draw calls: 20
- Estimated VRAM (MiB): 209.76
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 4096
- Scene bounds size (m): `[5282.52,997.89,5282.52]`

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
- Input triangles: 92578

## Findings (10)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `209.7642`
- Limit: `48`
- Targets: `{"textureNames":["Texture 5 [texture 4] 4096x4096 85.12 MiB","Texture 6 [texture 5] 4096x4096 85.12 MiB","Texture 7 [texture 6] 4096x4096 85.12 MiB","Texture 8 [texture 7] 4096x4096 85.12 MiB","Texture 1 [texture 0] 2048x2048 21.28 MiB"],"nodeNames":["Object_13","Object_16","Object_15","Object_14","Object_12"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 5 \[texture 4\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 6 \[texture 5\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 7 \[texture 6\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 8 \[texture 7\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 1 \[texture 0\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 0

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 5 [texture 4] 4096x4096 85.12 MiB","Texture 6 [texture 5] 4096x4096 85.12 MiB","Texture 7 [texture 6] 4096x4096 85.12 MiB","Texture 8 [texture 7] 4096x4096 85.12 MiB","Texture 1 [texture 0] 2048x2048 21.28 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 5 \[texture 4\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 6 \[texture 5\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 7 \[texture 6\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 8 \[texture 7\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 1 \[texture 0\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 1

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `5282.5215`
- Limit: `50`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_5"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `997.8897`
- Limit: `30`
- Targets: `{"nodeNames":["Object_21","Object_6","Object_7"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `5282.5215`
- Limit: `50`
- Targets: `{"nodeNames":["Object_3","Object_21","Object_22"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 4

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-111.0183`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 111.0183 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+111.0183 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 5

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1937936484`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 6

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1937936484`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 7

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `30383694.5185`
- Limit: `10`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_5","Object_6","Object_7","Object_8","Object_9","Object_10","Object_11","Object_12"],"materialNames":["agia","tierra","Base_y_Calles","Concreto_edifs","Edifs_Cristal","Edifs_chicos","Puente"]}`
- Finding:
> Double-sided surfaces total 30383694.5185 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 8

### [WARN] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `5282.5215`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 9
