# Walkcheck repair report

- Verdict: REJECT
- Source: `low-poly_city_buildings.glb`
- Source SHA-256: `a21c70cd21d635a6c2968fbec2d32fd45a7893743eff6a06958e73ded22ba2fd`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 7150
- Draw calls: 22
- Estimated VRAM (MiB): 67.27
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 4096
- Scene bounds size (m): `[5.74,2.81,4.56]`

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
- Input triangles: 7150

## Findings (4)

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB","Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 4 [texture 3] 2048x1024 10.64 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 4 \[texture 3\], 2048×1024: 10.64 MiB raw RGBA8; about 2.66 MiB effective
- Original finding index: 0

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `5.7402`
- Limit: `expected dimensions around 10-12000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 1

### [ERROR] `L4_NAVMESH_EMPTY`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `85`
- Limit: `> 0 connected polygons`
- Finding:
> No connected navigation mesh remains for the configured agent.
- Suggested fix:
> Widen passages, raise low ceilings, and check floor orientation.
- Original finding index: 2

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `48.3979`
- Limit: `2`
- Targets: `{"nodeNames":["Object_8","Object_24","Object_28","Object_10","Object_12","Object_6","Object_32","Object_14","Object_18","Object_16"],"materialNames":["ground","material"]}`
- Finding:
> Double-sided surfaces total 48.3979 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 3
