# Walkcheck repair report

- Verdict: REJECT
- Source: `destroyed_car_07_raw_scan.glb`
- Source SHA-256: `105304d04b64608be1b7032e501244093324f6f528eb03d593ff72b2f2a0ea95`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 2500000
- Draw calls: 32
- Estimated VRAM (MiB): 177.65
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 8192
- Scene bounds size (m): `[11.6,7.03,15.62]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (6)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `2500000`
- Limit: `50000`
- Targets: `{"nodeNames":["Object_2","Object_10","Object_8","Object_4","Object_27"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_2 \(97,209 tris\), Object\_10 \(95,627 tris\), Object\_8 \(94,890 tris\), Object\_4 \(94,223 tris\), Object\_27 \(92,090 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `32`
- Limit: `16`
- Targets: `{"nodeNames":["Object_10","Object_11","Object_12","Object_13","Object_14"],"materialNames":["geo_dead_Material_u1_v1"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_10 \(1 primitives\), Object\_11 \(1 primitives\), Object\_12 \(1 primitives\), Object\_13 \(1 primitives\), Object\_14 \(1 primitives\). Top materials by primitive count: geo\_dead\_Material\_u1\_v1 \(32\). Merge enough groups to save at least 16 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `177.6455`
- Limit: `32`
- Targets: `{"textureNames":["Texture 1 [texture 0] 8192x8192 340.48 MiB"],"nodeNames":["Object_2","Object_10","Object_8","Object_4","Object_27"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
- Original finding index: 2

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
- Original finding index: 3

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-3.7465`
- Limit: `0.05`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 3.7465 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+3.7465 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 4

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
- Original finding index: 5
