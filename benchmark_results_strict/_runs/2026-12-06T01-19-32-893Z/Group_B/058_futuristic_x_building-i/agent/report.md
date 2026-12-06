# Walkcheck repair report

- Verdict: REJECT
- Source: `futuristic_x_building-i.glb`
- Source SHA-256: `79f0018af564539583513c6fb2e948b8edd3a36f48d7799a0d466b070588777f`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 101734
- Draw calls: 1
- Estimated VRAM (MiB): 19.09
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 1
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
- Walkable area (%): 100
- Navigation mesh polygons: 1
- Input triangles: 101734

## Findings (8)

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

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[0.017636998348601662,1.799999972051159,-0.10404093293109545]`
- Targets: `{"nodeNames":["Sketchfab_model","base.fbx","RootNode"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 1

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 2

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 3

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.13`
- Limit: `12`
- Position (meters): `[0.017636998348601662,1.799999972051159,-0.10404093293109545]`
- Finding:
> The total agent-valid navmesh area is only 0.13 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 4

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
- Original finding index: 5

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
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 3 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.02,1.55,-0.24]`
- Targets: `{"nodeNames":["model_model_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 3 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7
