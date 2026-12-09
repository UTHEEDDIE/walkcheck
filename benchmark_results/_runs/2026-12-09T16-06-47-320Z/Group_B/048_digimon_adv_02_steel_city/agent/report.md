# Walkcheck repair report

- Verdict: REJECT
- Source: `digimon_adv_02_steel_city.glb`
- Source SHA-256: `8848e6e4b14eeb9c069cf88e99891ad4e33ada74efffbd697b9f88c7b6ced016`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 2970486
- Draw calls: 27
- Estimated VRAM (MiB): 169.63
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 2048
- Scene bounds size (m): `[1.9,1.39,1.9]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 0
- Navigation mesh polygons: 0
- Input triangles: 2970486

## Findings (8)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `2970486`
- Limit: `350000`
- Targets: `{"nodeNames":["Object_15","Object_31","Object_22","Object_29","Object_16"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_15 \(117,480 tris\), Object\_31 \(116,036 tris\), Object\_22 \(115,405 tris\), Object\_29 \(114,953 tris\), Object\_16 \(114,344 tris\).
- Original finding index: 0

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `169.6306`
- Limit: `128`
- Targets: `{"textureNames":["Texture 1 [texture 0] 2048x2048 21.28 MiB","Texture 2 [texture 1] 2048x2048 21.28 MiB","Texture 3 [texture 2] 2048x2048 21.28 MiB"],"nodeNames":["Object_15","Object_31","Object_22","Object_29","Object_16"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 1 \[texture 0\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 2 \[texture 1\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 3 \[texture 2\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 1

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `1.9032`
- Limit: `expected dimensions around 10-12000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 2

### [WARN] `L1_TEXEL_DENSITY`

- Layer: `L1`
- Agent: `—`
- Measured: `1076.1096`
- Limit: `px per meter`
- Targets: `{"textureNames":["Texture 1 2048x2048","Texture 2 2048x2048","Texture 3 2048x2048"]}`
- Finding:
> A 2048px texture is used on a 1.9m object; texel density is likely wasted.
- Suggested fix:
> Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.
- Original finding index: 3

### [WARN] `L2_DEGENERATE_TRIANGLES`

- Layer: `L2`
- Agent: `—`
- Measured: `1`
- Limit: `0`
- Targets: `{"nodeNames":["Object_20"]}`
- Finding:
> Found 1 zero-area or non-finite triangle\(s\) across 1 mesh node\(s\).
- Suggested fix:
> Remove degenerate faces and duplicate vertices before export; they waste triangles and can break normals/tangents.
- Original finding index: 4

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `23.9404`
- Limit: `2`
- Targets: `{"nodeNames":["Object_15","Object_6","Object_14","Object_31","Object_17","Object_24","Object_13","Object_11","Object_10","Object_23"],"materialNames":["material_0"]}`
- Finding:
> Double-sided surfaces total 23.9404 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 5

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.7093`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.7093 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.7093 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 6

### [WARN] `L4_GEOMETRY_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2970486`
- Limit: `2000000`
- Finding:
> Navigation analysis was skipped because structural geometry exceeds its safe limit.
- Suggested fix:
> Reduce geometry before running walkability analysis.
- Original finding index: 7
