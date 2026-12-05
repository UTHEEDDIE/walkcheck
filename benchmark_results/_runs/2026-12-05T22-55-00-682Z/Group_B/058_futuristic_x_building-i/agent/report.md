# Walkcheck repair report

- Verdict: REJECT
- Source: `futuristic_x_building-i.glb`
- Source SHA-256: `79f0018af564539583513c6fb2e948b8edd3a36f48d7799a0d466b070588777f`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 101734
- Draw calls: 1
- Estimated VRAM (MiB): 19.09
- Walkable area (%): 0
- Floor openings: 1
- Navigation mesh polygons: 0
- Largest texture (px): 2048
- Scene bounds size (m): `[1.76,1.72,1.77]`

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
- Input triangles: 101734

## Findings (4)

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `1.7681`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 0

### [ERROR] `L4_NAVMESH_EMPTY`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `70`
- Limit: `> 0 connected polygons`
- Finding:
> No connected navigation mesh remains for the configured agent.
- Suggested fix:
> Widen passages, raise low ceilings, and check floor orientation.
- Original finding index: 1

### [WARN] `L1_TEXEL_DENSITY`

- Layer: `L1`
- Agent: `—`
- Measured: `1158.3344`
- Limit: `px per meter`
- Targets: `{"textureNames":["Texture 1 2048x2048","Texture 2 2048x2048","Texture 3 2048x2048"]}`
- Finding:
> A 2048px texture is used on a 1.77m object; texel density is likely wasted.
- Suggested fix:
> Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.
- Original finding index: 2

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `15.919`
- Limit: `10`
- Targets: `{"nodeNames":["model_model_0"],"materialNames":["model"]}`
- Finding:
> Double-sided surfaces total 15.919 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 3
