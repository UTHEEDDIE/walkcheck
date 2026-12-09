# Walkcheck repair report

- Verdict: REJECT
- Source: `interior_15__minimalist_panoramic_viem.glb`
- Source SHA-256: `eb754e3d0d87a4ff309c9e0fe010c7cb9e3fa267b217f4fb0e2f3ec0740c24b2`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 12471
- Draw calls: 50
- Estimated VRAM (MiB): 75.05
- Walkable area (%): 77.7
- Floor openings: 0
- Navigation mesh polygons: 260
- Largest texture (px): 4096
- Scene bounds size (m): `[103.4,52.47,103.4]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 77.7
- Navigation mesh polygons: 260
- Input triangles: 12471

## Findings (10)

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 12 [texture 11] 4096x4096 85.12 MiB","Texture 13 [texture 12] 4096x4096 85.12 MiB","Texture 14 [texture 13] 4096x4096 85.12 MiB","Texture 11 [texture 10] 2048x1024 10.64 MiB","Texture 1 [texture 0] 1024x1024 5.32 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 12 \[texture 11\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 13 \[texture 12\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 14 \[texture 13\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 11 \[texture 10\], 2048×1024: 10.64 MiB raw RGBA8; about 2.66 MiB effective - Texture 1 \[texture 0\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
- Original finding index: 0

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-4.9438`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 4.9438 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+4.9438 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 1

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `31054.709`
- Limit: `2`
- Targets: `{"nodeNames":["Sphere_Material.005_0","Plane.002_Material.001_0","Cube.003_Material.003_0","Plane.001_Material.002_0","Cube.001_Material.003_0","Cube.007_������������_0","Plane.003_Material.006_0","Plane_Material.001_0","Plane.006_Material.007_0","Cube.002_Material.003_0"],"materialNames":["Material.005","Material.001","Material.003","Material.002","material_5","Material.006","Material.007","Material.013","Material.004","material"]}`
- Finding:
> Double-sided surfaces total 31054.709 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 2

### [WARN] `L2_BOUNDS_OUTLIER`

- Layer: `L2`
- Agent: `—`
- Measured: `1`
- Limit: `0 nodes outside the compact geometry bounds`
- Position (meters): `[0,21.29,0]`
- Targets: `{"nodeNames":["Sphere_Material.005_0"],"nodeBounds":[{"name":"Sphere_Material.005_0","path":"Sketchfab_model/7212a185a74042b5b26c1deb4af1923b.fbx/RootNode/Sphere/Sphere_Material.005_0","min":[-51.7,-4.94,-51.7],"max":[51.7,47.53,51.7],"position":[0,21.29,0],"size":[103.4,52.47,103.4]}]}`
- Finding:
> A small amount of geometry expands the scene bounds away from the compact asset.
- Suggested fix:
> Review the listed nodes; distant cameras, background meshes, and accidental exports often cause this pattern. Nodes and coordinates: Sphere\_Material.005\_0 at \[0, 21.29, 0\] \(960 triangles\)
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 129.3 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[6.96,2.44,6.15]`
- Targets: `{"nodeNames":["node_0.001_Material.010_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 129.3 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 117 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[8.75,9.53,-6.1]`
- Targets: `{"nodeNames":["node_0_Material.008_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 117 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 58.5 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-17.23,4.9,-11.35]`
- Targets: `{"nodeNames":["Cube.016_������������_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 58.5 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 34.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[11.75,4.87,-8.5]`
- Targets: `{"nodeNames":["node_0_Material.008_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 34.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 28.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[9.71,0.06,-11.56]`
- Targets: `{"nodeNames":["Cube.019_������������_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 28.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `10`
- Limit: `1 connected walkable component`
- Position (meters): `[8.591362399499388,9.556232929229736,-5.95297913782805]`
- Targets: `{"nodeNames":["Cube.010","Cube.010_Material.002_0","Cube.010_������������_0"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected. Nearest component centers: \[8.59, 9.56, -5.95\] \(778.68 m²\) and \[8.72, 4.96, -5.35\] \(168.66 m²\), approximately 4.64 m apart
- Original finding index: 9
