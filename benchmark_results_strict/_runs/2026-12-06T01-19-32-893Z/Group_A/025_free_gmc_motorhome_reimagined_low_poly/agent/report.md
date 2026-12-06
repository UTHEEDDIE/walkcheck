# Walkcheck repair report

- Verdict: REJECT
- Source: `free_gmc_motorhome_reimagined_low_poly.glb`
- Source SHA-256: `74579f798acd3b278c12d55d7497472d8f2ad1b39c0cc6f806d41a0be432a5ff`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 43400
- Draw calls: 11
- Estimated VRAM (MiB): 139.87
- Walkable area (%): 61.31
- Floor openings: 0
- Navigation mesh polygons: 9
- Largest texture (px): 4096
- Scene bounds size (m): `[3.21,3.18,9.29]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 61.31
- Navigation mesh polygons: 9
- Input triangles: 43400

## Findings (14)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `139.8717`
- Limit: `48`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB","Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 4 [texture 3] 4096x4096 85.12 MiB","Texture 5 [texture 4] 4096x4096 85.12 MiB"],"nodeNames":["Object_16","Object_10","Object_14","Object_8","Object_18"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 4 \[texture 3\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 5 \[texture 4\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 0

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB","Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 4 [texture 3] 4096x4096 85.12 MiB","Texture 5 [texture 4] 4096x4096 85.12 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 4 \[texture 3\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 5 \[texture 4\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 1

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-1.4026`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 1.4026 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+1.4026 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 2

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[0.036301230886034486,1.497434460245581,2.2719771158875983]`
- Targets: `{"nodeNames":["Cube.003_2","Object_8","Cube.002_5"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 3

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 4

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 5

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Object_24"],"materialNames":["windows"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 6

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `221.8681`
- Limit: `10`
- Targets: `{"nodeNames":["Object_10","Object_16"],"materialNames":["interior","clay"]}`
- Finding:
> Double-sided surfaces total 221.8681 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.97,1.41,-1.48]`
- Targets: `{"nodeNames":["Object_16"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 5.76 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.91,1.45,-1.49]`
- Targets: `{"nodeNames":["Object_16"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 5.76 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 2.04 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.3,1.27,-4.16]`
- Targets: `{"nodeNames":["Object_10"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 2.04 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 2.04 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-1.02,1.23,2.39]`
- Targets: `{"nodeNames":["Object_16"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 2.04 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 2.04 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.98,1.24,2.5]`
- Targets: `{"nodeNames":["Object_22"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 2.04 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `1 connected walkable component`
- Position (meters): `[-0.0004243125922264183,1.5526314711151463,-0.33504734063414077]`
- Targets: `{"nodeNames":["Sketchfab_model","root","GLTF_SceneRootNode"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[0, 1.55, -0.34\] \(10.6 m²\) and \[0.05, -0.6, -0.95\] \(6.69 m²\), approximately 2.24 m apart
- Original finding index: 13
