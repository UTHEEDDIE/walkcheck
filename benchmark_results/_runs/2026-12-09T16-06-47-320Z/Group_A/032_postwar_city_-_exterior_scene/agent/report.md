# Walkcheck repair report

- Verdict: REJECT
- Source: `postwar_city_-_exterior_scene.glb`
- Source SHA-256: `f60696db9ca9eb372502408231d35c26b1e6aac879061172dd8405b9697e3515`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 166600
- Draw calls: 81
- Estimated VRAM (MiB): 181.76
- Walkable area (%): 54.57
- Floor openings: 2
- Navigation mesh polygons: 590
- Largest texture (px): 4096
- Scene bounds size (m): `[168.09,69.07,168.09]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 54.57
- Navigation mesh polygons: 590
- Input triangles: 166600

## Findings (17)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `181.7597`
- Limit: `128`
- Targets: `{"textureNames":["Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 7 [texture 6] 4096x4096 85.12 MiB","Texture 8 [texture 7] 4096x4096 85.12 MiB","Texture 20 [texture 19] 4096x4096 85.12 MiB","Texture 1 [texture 0] 4096x2048 42.56 MiB"],"nodeNames":["Icosphere.366_0","IVY_Curve.001_0","IVY_Curve.001_1","Plane.001_0","Sphere_0"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 7 \[texture 6\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 8 \[texture 7\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 20 \[texture 19\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 1 \[texture 0\], 4096×2048: 42.56 MiB raw RGBA8; about 10.64 MiB effective
- Original finding index: 0

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 7 [texture 6] 4096x4096 85.12 MiB","Texture 8 [texture 7] 4096x4096 85.12 MiB","Texture 20 [texture 19] 4096x4096 85.12 MiB","Texture 1 [texture 0] 4096x2048 42.56 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 7 \[texture 6\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 8 \[texture 7\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 20 \[texture 19\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 1 \[texture 0\], 4096×2048: 42.56 MiB raw RGBA8; about 10.64 MiB effective
- Original finding index: 1

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `168.0863`
- Limit: `120`
- Targets: `{"nodeNames":["Sphere_0","42526024.001_0","42526024_0","42526024.016_0","42526024.006_0"],"nodeBounds":[{"name":"Sphere_0","path":"Sketchfab_model/Root/Sphere/Sphere_0","min":[-103.78,-14.01,-122.94],"max":[123.86,55.06,104.7],"position":[10.04,20.52,-9.12],"size":[227.64,69.07,227.64]},{"name":"42526024.001_0","path":"Sketchfab_model/Root/map.osm/42526024.001/42526024.001_0","min":[-68.56,-0.34,-100.27],"max":[85.22,0.01,61.14],"position":[8.33,-0.16,-19.57],"size":[153.78,0.35,161.42]},{"name":"42526024_0","path":"Sketchfab_model/Root/map.osm/42526024/42526024_0","min":[-42.27,-0.32,-77.78],"max":[50.01,16.89,27.33],"position":[3.87,8.29,-25.22],"size":[92.27,17.21,105.11]},{"name":"42526024.016_0","path":"Sketchfab_model/Root/map.osm/42526024.016/42526024.016_0","min":[-42.27,-0.32,-77.78],"max":[50.01,16.89,27.33],"position":[3.87,8.29,-25.22],"size":[92.27,17.21,105.11]},{"name":"42526024.006_0","path":"Sketchfab_model/Root/map.osm/42526024.006/42526024.006_0","min":[-44.35,-0.32,-51.46],"max":[47.48,12.39,42.73],"position":[1.57,6.03,-4.36],"size":[91.83,12.71,94.19]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: Sphere\_0 \(227.64 m, bbox \[-103.78, -14.01, -122.94\]–\[123.86, 55.06, 104.7\]\), 42526024.001\_0 \(153.78 m, bbox \[-68.56, -0.34, -100.27\]–\[85.22, 0.01, 61.14\]\), 42526024\_0 \(92.27 m, bbox \[-42.27, -0.32, -77.78\]–\[50.01, 16.89, 27.33\]\), 42526024.016\_0 \(92.27 m, bbox \[-42.27, -0.32, -77.78\]–\[50.01, 16.89, 27.33\]\), 42526024.006\_0 \(91.83 m, bbox \[-44.35, -0.32, -51.46\]–\[47.48, 12.39, 42.73\]\).
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `168.0863`
- Limit: `120`
- Targets: `{"nodeNames":["Sphere_0","42526024.001_0","42526024.014_0","42526024_0","42526024.016_0"],"nodeBounds":[{"name":"Sphere_0","path":"Sketchfab_model/Root/Sphere/Sphere_0","min":[-103.78,-14.01,-122.94],"max":[123.86,55.06,104.7],"position":[10.04,20.52,-9.12],"size":[227.64,69.07,227.64]},{"name":"42526024.001_0","path":"Sketchfab_model/Root/map.osm/42526024.001/42526024.001_0","min":[-68.56,-0.34,-100.27],"max":[85.22,0.01,61.14],"position":[8.33,-0.16,-19.57],"size":[153.78,0.35,161.42]},{"name":"42526024.014_0","path":"Sketchfab_model/Root/map.osm/42526024.014/42526024.014_0","min":[-28.91,-0.3,-76.43],"max":[60.48,16.91,30.84],"position":[15.79,8.3,-22.8],"size":[89.38,17.21,107.27]},{"name":"42526024_0","path":"Sketchfab_model/Root/map.osm/42526024/42526024_0","min":[-42.27,-0.32,-77.78],"max":[50.01,16.89,27.33],"position":[3.87,8.29,-25.22],"size":[92.27,17.21,105.11]},{"name":"42526024.016_0","path":"Sketchfab_model/Root/map.osm/42526024.016/42526024.016_0","min":[-42.27,-0.32,-77.78],"max":[50.01,16.89,27.33],"position":[3.87,8.29,-25.22],"size":[92.27,17.21,105.11]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: Sphere\_0 \(227.64 m, bbox \[-103.78, -14.01, -122.94\]–\[123.86, 55.06, 104.7\]\), 42526024.001\_0 \(161.42 m, bbox \[-68.56, -0.34, -100.27\]–\[85.22, 0.01, 61.14\]\), 42526024.014\_0 \(107.27 m, bbox \[-28.91, -0.3, -76.43\]–\[60.48, 16.91, 30.84\]\), 42526024\_0 \(105.11 m, bbox \[-42.27, -0.32, -77.78\]–\[50.01, 16.89, 27.33\]\), 42526024.016\_0 \(105.11 m, bbox \[-42.27, -0.32, -77.78\]–\[50.01, 16.89, 27.33\]\).
- Original finding index: 3

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-14.0095`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 14.0095 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+14.0095 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 4

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.9`
- Limit: `0`
- Position (meters): `[10.05,54.79,-9.11]`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 5

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.9`
- Limit: `0`
- Position (meters): `[10.05,55.03,-9.11]`
- Targets: `{"nodeNames":["IVY_Curve_0","Sphere_0","Icosphere.366_0","IVY_Curve.001_1"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 6

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["TexturesCom_NaturePlants0052_1_alphamasked_S.134_0"],"materialNames":["TexturesCom_NaturePlants0052_1_alphamasked_S"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 7

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `58379.8392`
- Limit: `2`
- Targets: `{"nodeNames":["Sphere_0","42526024.001_0","42526024.016_0","42526024_0","42526024.012_0","42526024.006_0","42526024.005_0","42526024.014_0","42526024.011_0","42526024.010_0"],"materialNames":["ciel","route","wall.002","wall.003","wall","wall.001","wall.buidings","wall.buidings.003","TexturesCom_HighRiseTowers0146_S","grass"]}`
- Finding:
> Double-sided surfaces total 58379.8392 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 8

### [WARN] `L2_BOUNDS_OUTLIER`

- Layer: `L2`
- Agent: `—`
- Measured: `3`
- Limit: `0 nodes outside the compact geometry bounds`
- Position (meters): `[10.04,20.52,-9.12]`
- Targets: `{"nodeNames":["Sphere_0","42526024.001_0","42526024.014_0"],"nodeBounds":[{"name":"Sphere_0","path":"Sketchfab_model/Root/Sphere/Sphere_0","min":[-74.01,-14.01,-93.17],"max":[94.08,55.06,74.92],"position":[10.04,20.52,-9.12],"size":[168.09,69.07,168.09]},{"name":"42526024.001_0","path":"Sketchfab_model/Root/map.osm/42526024.001/42526024.001_0","min":[-30.97,-0.23,-72.22],"max":[47.63,-0.1,33.09],"position":[8.33,-0.16,-19.57],"size":[78.6,0.13,105.31]},{"name":"42526024.014_0","path":"Sketchfab_model/Root/map.osm/42526024.014/42526024.014_0","min":[-3.99,-0.22,-70.12],"max":[33.05,16.85,26.43],"position":[14.53,8.31,-21.84],"size":[37.04,17.07,96.55]}]}`
- Finding:
> A small amount of geometry expands the scene bounds away from the compact asset.
- Suggested fix:
> Review the listed nodes; distant cameras, background meshes, and accidental exports often cause this pattern. Nodes and coordinates: Sphere\_0 at \[10.04, 20.52, -9.12\] \(8192 triangles\); 42526024.001\_0 at \[8.33, -0.16, -19.57\] \(1096 triangles\); 42526024.014\_0 at \[14.53, 8.31, -21.84\] \(20 triangles\)
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 366.6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[8.19,-0.17,-19.52]`
- Targets: `{"nodeNames":["IVY_Curve.001_1"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 366.6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 43.5 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[17.56,8.02,-14.66]`
- Targets: `{"nodeNames":["Icosphere.366_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 43.5 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 29.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-1.91,9.59,-22.82]`
- Targets: `{"nodeNames":["Plane.001_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 29.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 24 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-2.01,9.08,-14.15]`
- Targets: `{"nodeNames":["Plane.001_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 24 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 13

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 18.6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[17.79,12.58,0.28]`
- Targets: `{"nodeNames":["Sphere_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 18.6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 14

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `24`
- Limit: `1 connected walkable component`
- Position (meters): `[10.29713311496056,-0.08397702130509888,-23.855970951316362]`
- Targets: `{"nodeNames":["TexturesCom_BuildingsDerelict0132_S","TexturesCom_BuildingsDerelict0132_S_0","TexturesCom_BuildingsDerelict0132_S_1"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected. Nearest component centers: \[10.3, -0.08, -23.86\] \(6210.9 m²\) and \[9.33, -0.01, -21.02\] \(2.43 m²\), approximately 3 m apart
- Original finding index: 15

### [WARN] `L4_BOTTLENECK`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.45`
- Limit: `0.9`
- Position (meters): `[15.50534362792968,39.72801475524903,-57.54197692871094]`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 16
