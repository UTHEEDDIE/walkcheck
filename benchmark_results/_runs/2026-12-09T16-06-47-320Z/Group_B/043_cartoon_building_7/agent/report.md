# Walkcheck repair report

- Verdict: REJECT
- Source: `cartoon_building_7.glb`
- Source SHA-256: `35c4406ff6ecd4fca689c26309c98847fcea46bc46db41b23b63bf7cb1f95742`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 661999
- Draw calls: 6
- Estimated VRAM (MiB): 41.92
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 2048
- Scene bounds size (m): `[1.9,1.22,0.65]`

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
- Input triangles: 661999

## Findings (6)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `661999`
- Limit: `150000`
- Targets: `{"nodeNames":["Mesh_0_Material.001_0"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Mesh\_0\_Material.001\_0 \(661,999 tris\).
- Original finding index: 0

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `1.8993`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 1

### [ERROR] `L4_NAVMESH_EMPTY`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `22`
- Limit: `> 0 connected polygons`
- Finding:
> No connected navigation mesh remains for the configured agent.
- Suggested fix:
> Widen passages, raise low ceilings, and check floor orientation.
- Original finding index: 2

### [WARN] `L1_TEXEL_DENSITY`

- Layer: `L1`
- Agent: `—`
- Measured: `1078.2915`
- Limit: `px per meter`
- Targets: `{"textureNames":["Texture 1 2048x2048","Texture 2 2048x2048"]}`
- Finding:
> A 2048px texture is used on a 1.9m object; texel density is likely wasted.
- Suggested fix:
> Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.
- Original finding index: 3

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `9.6482`
- Limit: `2`
- Targets: `{"nodeNames":["Mesh_0_Material.001_0"],"materialNames":["Material.001"]}`
- Finding:
> Double-sided surfaces total 9.6482 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 4

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.6114`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.6114 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.6114 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 5
