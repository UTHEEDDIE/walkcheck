# Walkcheck repair report

- Verdict: REJECT
- Source: `destroyed_car_07_raw_scan.glb`
- Source SHA-256: `105304d04b64608be1b7032e501244093324f6f528eb03d593ff72b2f2a0ea95`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 2500000
- Draw calls: 32
- Estimated VRAM (MiB): 177.65
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 8192
- Scene bounds size (m): `[11.6,7.03,15.62]`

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
- Input triangles: 2500000

## Findings (6)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `2500000`
- Limit: `150000`
- Targets: `{"nodeNames":["Object_2","Object_10","Object_8","Object_4","Object_27"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_2 \(97,209 tris\), Object\_10 \(95,627 tris\), Object\_8 \(94,890 tris\), Object\_4 \(94,223 tris\), Object\_27 \(92,090 tris\).
- Original finding index: 0

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `177.6455`
- Limit: `48`
- Targets: `{"textureNames":["Texture 1 [texture 0] 8192x8192 340.48 MiB"],"nodeNames":["Object_2","Object_10","Object_8","Object_4","Object_27"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
- Original finding index: 1

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `8192`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 1 [texture 0] 8192x8192 340.48 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
- Original finding index: 2

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-3.7465`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 3.7465 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+3.7465 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 3

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `470.7709`
- Limit: `10`
- Targets: `{"nodeNames":["Object_2","Object_3","Object_4","Object_5","Object_7","Object_8","Object_9","Object_10","Object_11","Object_12"],"materialNames":["geo_dead_Material_u1_v1"]}`
- Finding:
> Double-sided surfaces total 470.7709 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 4

### [WARN] `L4_GEOMETRY_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2500000`
- Limit: `2000000`
- Finding:
> Navigation analysis was skipped because structural geometry exceeds its safe limit.
- Suggested fix:
> Reduce geometry before running walkability analysis.
- Original finding index: 5
