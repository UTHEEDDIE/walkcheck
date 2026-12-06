# Walkcheck repair report

- Verdict: REJECT
- Source: `interior_15__minimalist_panoramic_viem.glb`
- Source SHA-256: `eb754e3d0d87a4ff309c9e0fe010c7cb9e3fa267b217f4fb0e2f3ec0740c24b2`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 12471
- Draw calls: 50
- Estimated VRAM (MiB): 75.05
- Walkable area (%): 75.74
- Floor openings: 0
- Navigation mesh polygons: 706
- Largest texture (px): 4096
- Scene bounds size (m): `[103.4,52.47,103.4]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 75.74
- Navigation mesh polygons: 706
- Input triangles: 12471

## Findings (13)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `75.0493`
- Limit: `48`
- Targets: `{"textureNames":["Texture 12 [texture 11] 4096x4096 85.12 MiB","Texture 13 [texture 12] 4096x4096 85.12 MiB","Texture 14 [texture 13] 4096x4096 85.12 MiB","Texture 11 [texture 10] 2048x1024 10.64 MiB","Texture 1 [texture 0] 1024x1024 5.32 MiB"],"nodeNames":["node_0.001_Material.010_0","node_0_Material.008_0","node_0.005_Material.012_0","Sphere_Material.005_0","Plane.003_Material.006_0"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 12 \[texture 11\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 13 \[texture 12\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 14 \[texture 13\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 11 \[texture 10\], 2048×1024: 10.64 MiB raw RGBA8; about 2.66 MiB effective
> - Texture 1 \[texture 0\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
- Original finding index: 0

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 12 [texture 11] 4096x4096 85.12 MiB","Texture 13 [texture 12] 4096x4096 85.12 MiB","Texture 14 [texture 13] 4096x4096 85.12 MiB","Texture 11 [texture 10] 2048x1024 10.64 MiB","Texture 1 [texture 0] 1024x1024 5.32 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 12 \[texture 11\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 13 \[texture 12\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 14 \[texture 13\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 11 \[texture 10\], 2048×1024: 10.64 MiB raw RGBA8; about 2.66 MiB effective
> - Texture 1 \[texture 0\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
- Original finding index: 1

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `103.4031`
- Limit: `50`
- Targets: `{"nodeNames":["Sphere_Material.005_0","Plane.004_������������_0","Plane.001_Material.002_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `52.4689`
- Limit: `30`
- Targets: `{"nodeNames":["Sphere_Material.005_0","Plane.005_������������_0","Cube_Material.003_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `103.4031`
- Limit: `50`
- Targets: `{"nodeNames":["Sphere_Material.005_0","Plane.002_Material.001_0","Plane.002_������������_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 4

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-4.9438`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 4.9438 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+4.9438 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 5

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `743044`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 6

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-3.061536930318072,-4.710433743760217,-4.861522642149805]`
- Targets: `{"nodeNames":["Sphere","Sphere_Material.005_0","Plane.004"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 7

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 8

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 9

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `31054.709`
- Limit: `10`
- Targets: `{"nodeNames":["Cube_Material.003_0","Cube.001_Material.003_0","Cube.002_Material.003_0","Cube.002_Material.004_0","Cube.003_Material.003_0","Cube.003_Material.002_0","Cube.004_������������_0","Cube.005_������������_0","Cube.006_������������_0","Cube.007_������������_0"],"materialNames":["Material.003","Material.004","Material.002","material","material_5","Material.001","Material.006","Material.007","Plane.007__0","Material.005"]}`
- Finding:
> Double-sided surfaces total 31054.709 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 10

### [WARN] `L2_BOUNDS_OUTLIER`

- Layer: `L2`
- Agent: `—`
- Measured: `1`
- Limit: `0 nodes outside the compact geometry bounds`
- Position (meters): `[0,21.29,0]`
- Finding:
> A small amount of geometry expands the scene bounds away from the compact asset.
- Suggested fix:
> Review the listed nodes; distant cameras, background meshes, and accidental exports often cause this pattern.
>
> Nodes and coordinates: Sphere\_Material.005\_0 at \[0, 21.29, 0\] \(960 triangles\)
- Original finding index: 11

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `11`
- Limit: `1 connected walkable component`
- Position (meters): `[8.630337709557823,4.956880038220034,-5.377051710628791]`
- Targets: `{"nodeNames":["Cube.010","Cube.010_Material.002_0","Cube.010_������������_0"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[8.63, 4.96, -5.38\] \(194.93 m²\) and \[9.9, 1.06, -6.64\] \(4.16 m²\), approximately 4.29 m apart
- Original finding index: 12
