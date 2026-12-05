# Walkcheck repair report

- Verdict: REJECT
- Source: `x-city-part--13-.glb`
- Source SHA-256: `84f328bbddd02941874f7d3bc7245397c7092269c4b97b23e8457d4cffe31970`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 937243
- Draw calls: 9
- Estimated VRAM (MiB): 112.15
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 4096
- Scene bounds size (m): `[1,0.8,1]`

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
- Input triangles: 937243

## Findings (5)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `937243`
- Limit: `350000`
- Targets: `{"nodeNames":["Object_8","Object_6","Object_4","Object_5","Object_7"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_8 \(115,187 tris\), Object\_6 \(114,862 tris\), Object\_4 \(114,846 tris\), Object\_5 \(114,263 tris\), Object\_7 \(113,771 tris\).
- Original finding index: 0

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
- Original finding index: 1

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `1.0001`
- Limit: `expected dimensions around 10-12000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 2

### [ERROR] `L4_NAVMESH_EMPTY`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0`
- Limit: `> 0 connected polygons`
- Finding:
> No connected navigation mesh remains for the configured agent.
- Suggested fix:
> Widen passages, raise low ceilings, and check floor orientation.
- Original finding index: 3

### [WARN] `L1_TEXEL_DENSITY`

- Layer: `L1`
- Agent: `—`
- Measured: `4095.4139`
- Limit: `px per meter`
- Targets: `{"textureNames":["Texture 1 4096x4096","Texture 2 4096x4096","Texture 3 4096x4096"]}`
- Finding:
> A 4096px texture is used on a 1m object; texel density is likely wasted.
- Suggested fix:
> Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.
- Original finding index: 4
