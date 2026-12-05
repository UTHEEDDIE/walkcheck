# Walkcheck repair report

- Verdict: REJECT
- Source: `low-poly_city_buildings.glb`
- Source SHA-256: `a21c70cd21d635a6c2968fbec2d32fd45a7893743eff6a06958e73ded22ba2fd`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 7150
- Draw calls: 22
- Estimated VRAM (MiB): 67.27
- Walkable area (%): 78.38
- Floor openings: 0
- Navigation mesh polygons: 4
- Largest texture (px): 4096
- Scene bounds size (m): `[5.74,2.81,4.56]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 78.38
- Navigation mesh polygons: 4
- Input triangles: 7150

## Findings (8)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `67.2703`
- Limit: `48`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB","Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 4 [texture 3] 2048x1024 10.64 MiB"],"nodeNames":["Object_24","Object_18","Object_30","Object_28","Object_32"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 4 \[texture 3\], 2048×1024: 10.64 MiB raw RGBA8; about 2.66 MiB effective
- Original finding index: 0

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB","Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 4 [texture 3] 2048x1024 10.64 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 4 \[texture 3\], 2048×1024: 10.64 MiB raw RGBA8; about 2.66 MiB effective
- Original finding index: 1

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[2.0685596841945246,0.07093218977436494,-0.4770094781042675]`
- Targets: `{"nodeNames":["���������.006_9","Object_18","���������.013_17"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 2

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 3

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 4

### [ERROR] `L4_BOTTLENECK`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.18`
- Limit: `0.9`
- Position (meters): `[1.1565596841945243,0.15781863666081186,-0.5730094781042676]`
- Targets: `{"nodeNames":["���������.002_5","Object_12","���������.009_11"]}`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 5

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.53`
- Limit: `12`
- Position (meters): `[2.0216631324703864,0.07093218977436494,-0.4549405125870263]`
- Finding:
> The total agent-valid navmesh area is only 0.53 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 6

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `48.3979`
- Limit: `10`
- Targets: `{"nodeNames":["Object_8"],"materialNames":["ground"]}`
- Finding:
> Double-sided surfaces total 48.3979 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 7
