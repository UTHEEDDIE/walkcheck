# Walkcheck repair report

- Verdict: REJECT
- Source: `city_ruins_1.glb`
- Source SHA-256: `9987911339876d2ed3d77d85a16153ce9228bf86bd63aadd0fe372fde71b4dcc`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 4000
- Draw calls: 1
- Estimated VRAM (MiB): 85.23
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 8192
- Scene bounds size (m): `[0.25,0.25,0.25]`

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
- Input triangles: 4000

## Findings (5)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `85.2311`
- Limit: `48`
- Targets: `{"textureNames":["Texture 1 [texture 0] 8192x4096 170.24 MiB","Texture 2 [texture 1] 8192x4096 170.24 MiB"],"nodeNames":["Sphere_Background_0"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 8192×4096: 170.24 MiB raw RGBA8; about 42.56 MiB effective
> - Texture 2 \[texture 1\], 8192×4096: 170.24 MiB raw RGBA8; about 42.56 MiB effective
- Original finding index: 0

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `8192`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 1 [texture 0] 8192x4096 170.24 MiB","Texture 2 [texture 1] 8192x4096 170.24 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 8192×4096: 170.24 MiB raw RGBA8; about 42.56 MiB effective
> - Texture 2 \[texture 1\], 8192×4096: 170.24 MiB raw RGBA8; about 42.56 MiB effective
- Original finding index: 1

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `0.248`
- Limit: `expected dimensions around 4-5000 m`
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
- Measured: `33032.2598`
- Limit: `px per meter`
- Targets: `{"textureNames":["Texture 1 8192x4096","Texture 2 8192x4096"]}`
- Finding:
> A 8192px texture is used on a 0.25m object; texel density is likely wasted.
- Suggested fix:
> Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.
- Original finding index: 4
