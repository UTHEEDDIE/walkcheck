# Walkcheck repair report

- Verdict: REJECT
- Source: `tipoca_city_interior.glb`
- Source SHA-256: `5951efa84b6892c519c63e508f465160447a608e0c5bb2389fa49a3970cf711a`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 87058
- Draw calls: 14
- Estimated VRAM (MiB): 3.97
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 34
- Largest texture (px): 0
- Scene bounds size (m): `[5.24,3.15,21.5]`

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
- Navigation mesh polygons: 34
- Input triangles: 87058

## Findings (6)

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-1.3297`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 1.3297 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+1.3297 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 0

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-0.002487576602361541,-1.2297360539993685,-5.845344856987207]`
- Targets: `{"nodeNames":["group1post_simulationvellumobject1","group1post_simulationvellumobject1_standardSurface19_0","group1pre_subcablevellumobject1"]}`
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

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["interior_standardSurface5_0"],"materialNames":["standardSurface5"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 4

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `447.2997`
- Limit: `10`
- Targets: `{"nodeNames":["interior_standardSurface2_0","interior_standardSurface5_0","interior_standardSurface7_0","interior_standardSurface6_0","door_rigth_standardSurface3_0","door_left_standardSurface4_0"],"materialNames":["standardSurface2","standardSurface5","standardSurface7","standardSurface6","standardSurface3","standardSurface4"]}`
- Finding:
> Double-sided surfaces total 447.2997 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 5
