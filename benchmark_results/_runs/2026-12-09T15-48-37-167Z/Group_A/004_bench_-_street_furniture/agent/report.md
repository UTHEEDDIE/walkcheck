# Walkcheck repair report

- Verdict: REJECT
- Source: `bench_-__street_furniture.glb`
- Source SHA-256: `69067b957a1bab8b83b04e85aae0224380ccc9b46184f8b1db42fc56d4a9b5db`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 5220
- Draw calls: 3
- Estimated VRAM (MiB): 48.1
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 2048
- Scene bounds size (m): `[1.88,0.44,0.66]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (4)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `48.0987`
- Limit: `32`
- Targets: `{"textureNames":["Texture 1 [texture 0] 2048x2048 21.28 MiB","Texture 2 [texture 1] 2048x2048 21.28 MiB","Texture 3 [texture 2] 2048x2048 21.28 MiB","Texture 4 [texture 3] 2048x2048 21.28 MiB","Texture 5 [texture 4] 2048x2048 21.28 MiB"],"nodeNames":["concret_Material.002_0","wood_Material_0","wood2_Material.001_0"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 1 \[texture 0\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 2 \[texture 1\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 3 \[texture 2\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 4 \[texture 3\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 5 \[texture 4\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 0

### [WARN] `L1_TEXEL_DENSITY`

- Layer: `L1`
- Agent: `—`
- Measured: `1091.117`
- Limit: `px per meter`
- Targets: `{"textureNames":["Texture 1 2048x2048","Texture 2 2048x2048","Texture 3 2048x2048","Texture 4 2048x2048","Texture 5 2048x2048"]}`
- Finding:
> A 2048px texture is used on a 1.88m object; texel density is likely wasted.
- Suggested fix:
> Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.
- Original finding index: 1

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `7.2362`
- Limit: `2`
- Targets: `{"nodeNames":["concret_Material.002_0","wood_Material_0","wood2_Material.001_0"],"materialNames":["Material.002","Material","Material.001"]}`
- Finding:
> Double-sided surfaces total 7.2362 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 2

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.1656`
- Limit: `0.05`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.1656 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.1656 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 3
