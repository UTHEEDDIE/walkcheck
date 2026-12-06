# Walkcheck repair report

- Verdict: REJECT
- Source: `antique_french_wooden_dresser.glb`
- Source SHA-256: `b173ca8805e58434e1875583e1436a8e1c7d2fb7b3d913a176030785d9bd8e80`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 1957884
- Draw calls: 18
- Estimated VRAM (MiB): 163.11
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 4096
- Scene bounds size (m): `[0.98,0.62,0.52]`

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
- Input triangles: 1957884

## Findings (6)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `1957884`
- Limit: `150000`
- Targets: `{"nodeNames":["Object_18","Object_19","Object_17","Object_4","Object_9"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_18 \(120,606 tris\), Object\_19 \(119,234 tris\), Object\_17 \(118,820 tris\), Object\_4 \(118,036 tris\), Object\_9 \(117,232 tris\).
- Original finding index: 0

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `163.1055`
- Limit: `48`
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
- Original finding index: 1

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
- Original finding index: 2

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `0.9798`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 3

### [ERROR] `L4_NAVMESH_EMPTY`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `12`
- Limit: `> 0 connected polygons`
- Finding:
> No connected navigation mesh remains for the configured agent.
- Suggested fix:
> Widen passages, raise low ceilings, and check floor orientation.
- Original finding index: 4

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
- Original finding index: 5
