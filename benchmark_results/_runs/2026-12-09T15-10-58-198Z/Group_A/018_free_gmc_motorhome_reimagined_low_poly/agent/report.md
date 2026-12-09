# Walkcheck repair report

- Verdict: REJECT
- Source: `free_gmc_motorhome_reimagined_low_poly.glb`
- Source SHA-256: `74579f798acd3b278c12d55d7497472d8f2ad1b39c0cc6f806d41a0be432a5ff`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 43400
- Draw calls: 11
- Estimated VRAM (MiB): 139.87
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 4096
- Scene bounds size (m): `[3.21,3.18,9.29]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (6)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `139.8717`
- Limit: `32`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB","Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 4 [texture 3] 4096x4096 85.12 MiB","Texture 5 [texture 4] 4096x4096 85.12 MiB"],"nodeNames":["Object_16","Object_10","Object_14","Object_8","Object_18"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 4 \[texture 3\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 5 \[texture 4\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 0

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB","Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 4 [texture 3] 4096x4096 85.12 MiB","Texture 5 [texture 4] 4096x4096 85.12 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 4 \[texture 3\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 5 \[texture 4\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 1

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-1.4026`
- Limit: `0.05`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 1.4026 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+1.4026 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 2

### [WARN] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `43400`
- Limit: `30000`
- Targets: `{"nodeNames":["Object_16","Object_10","Object_14","Object_8","Object_18"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Plan a decimation pass before the asset grows past 50,000 triangles. Top nodes: Object\_16 \(20,347 tris\), Object\_10 \(3,927 tris\), Object\_14 \(3,580 tris\), Object\_8 \(3,580 tris\), Object\_18 \(3,360 tris\).
- Original finding index: 3

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Object_24"],"materialNames":["windows"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 4

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `221.8681`
- Limit: `2`
- Targets: `{"nodeNames":["Object_16","Object_10","Object_24","Object_20","Object_22","Object_18","Object_14","Object_8","Object_6","Object_12"],"materialNames":["clay","interior","windows","clay.001"]}`
- Finding:
> Double-sided surfaces total 221.8681 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 5
