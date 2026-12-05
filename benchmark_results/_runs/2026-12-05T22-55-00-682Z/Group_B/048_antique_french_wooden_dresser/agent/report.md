# Walkcheck repair report

- Verdict: REJECT
- Source: `antique_french_wooden_dresser.glb`
- Source SHA-256: `b173ca8805e58434e1875583e1436a8e1c7d2fb7b3d913a176030785d9bd8e80`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 1957884
- Draw calls: 18
- Estimated VRAM (MiB): 163.11
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 4096
- Scene bounds size (m): `[0.98,0.62,0.52]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (5)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `1957884`
- Limit: `50000`
- Targets: `{"nodeNames":["Object_18","Object_19","Object_17","Object_4","Object_9"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_18 \(120,606 tris\), Object\_19 \(119,234 tris\), Object\_17 \(118,820 tris\), Object\_4 \(118,036 tris\), Object\_9 \(117,232 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `18`
- Limit: `16`
- Targets: `{"nodeNames":["Object_10","Object_11","Object_12","Object_13","Object_14"],"materialNames":["tripo_material_3be9be44-a5f7-4894-9c96-41cd8e1d163b"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_10 \(1 primitives\), Object\_11 \(1 primitives\), Object\_12 \(1 primitives\), Object\_13 \(1 primitives\), Object\_14 \(1 primitives\). Top materials by primitive count: tripo\_material\_3be9be44-a5f7-4894-9c96-41cd8e1d163b \(18\). Merge enough groups to save at least 2 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `163.1055`
- Limit: `32`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB","Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 3 [texture 2] 4096x4096 85.12 MiB"],"nodeNames":["Object_18","Object_19","Object_17","Object_4","Object_9"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 2

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB","Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 3 [texture 2] 4096x4096 85.12 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 3

### [WARN] `L1_TEXEL_DENSITY`

- Layer: `L1`
- Agent: `—`
- Measured: `4180.5865`
- Limit: `px per meter`
- Targets: `{"textureNames":["Texture 1 4096x4096","Texture 2 4096x4096","Texture 3 4096x4096"]}`
- Finding:
> A 4096px texture is used on a 0.98m object; texel density is likely wasted.
- Suggested fix:
> Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.
- Original finding index: 4
