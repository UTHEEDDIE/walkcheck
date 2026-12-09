# Walkcheck repair report

- Verdict: REJECT
- Source: `pool_room_furniture_scene_-_for_client.glb`
- Source SHA-256: `56264d1b1384aebae9b20676ee49ad523c53bd932d85911f3ffab02635b56be1`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 347849
- Draw calls: 35
- Estimated VRAM (MiB): 24.77
- Walkable area (%): 48.46
- Floor openings: 0
- Navigation mesh polygons: 50
- Largest texture (px): 2048
- Scene bounds size (m): `[45.79,19.36,52.4]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 48.46
- Navigation mesh polygons: 50
- Input triangles: 347849

## Findings (13)

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-4.7974`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 4.7974 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+4.7974 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 0

### [ERROR] `L2_NEGATIVE_SCALE`

- Layer: `L2`
- Agent: `—`
- Measured: `1`
- Limit: `positive-determinant world matrix`
- Targets: `{"nodeNames":["Cube.011_0"]}`
- Finding:
> Found 1 mesh node\(s\) with a negative world-matrix determinant. Mirrored transforms invert normals and backface winding.
- Suggested fix:
> Apply the scale in Blender \(Object &gt; Apply &gt; Scale\), or remove the negative axis scale, then re-export.
- Original finding index: 1

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `1 node(s); 89.7 / 89.7 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[-6.8,-2.63,1.89]`
- Targets: `{"nodeNames":["Cube_2"],"materialNames":["Floor"]}`
- Finding:
> Found 1 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side. Affected nodes \(up to 5\): Cube\_2: 100% exposed \(89.7 / 89.7 m²\), node center \[-6.8, -2.63, 1.89\], sample points \[-2.46, -2.15, -3.39\], \[0.46, -3.44, -3.39\], \[-11.14, -2.15, 1.36\], \[-11.45, -3.44, -1.26\], \[-9.53, -2.15, -3.39\].
- Original finding index: 2

### [WARN] `GLTF_MESH_PRIMITIVE_GENERATED_TANGENT_SPACE`

- Layer: `L0`
- Agent: `—`
- Measured: `4`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Material requires a tangent space but the mesh primitive does not provide it. Runtime-generated tangent space may be non-portable across implementations. \(repeated 4 times\).
- Suggested fix:
> Review up to five affected glTF JSON paths: /meshes/5/primitives/0/material, /meshes/6/primitives/0/material, /meshes/7/primitives/0/material, /meshes/8/primitives/0/material.
- Original finding index: 3

### [WARN] `L1_UV_OUT_OF_RANGE`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Cube_2"],"materialNames":["Floor"]}`
- Finding:
> UV coordinates leave \[0,1\] on a CLAMP\_TO\_EDGE texture, or contain an exporter anomaly \(\|u\| or \|v\| &gt; 100\).
- Suggested fix:
> Set wrapS/wrapT to REPEAT for tiling materials, keep UVs inside \[0,1\] for CLAMP\_TO\_EDGE textures, and repair corrupted UV exports.
- Original finding index: 4

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `4468.4424`
- Limit: `2`
- Targets: `{"nodeNames":["Cube_0","Cube.007_0","Plane.009_0","Plane.005_0","Cube.011_0","Cube_4","Cube.012_0","Cube.013_0","Cube.015_0","Cube.014_0"],"materialNames":["Cream_Paint","Pool","Material.014","Material.012","Water","Pool_Tile","Root","Picket_Paint.002","Glass","ceramic_stone"]}`
- Finding:
> Double-sided surfaces total 4468.4424 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 33.3 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-2.71,-1.34,5.59]`
- Targets: `{"nodeNames":["Cube.003_1"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 33.3 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 18.6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-1.98,-0.86,-16.2]`
- Targets: `{"nodeNames":["Torus.001_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 18.6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 12 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[3.42,-0.69,2.7]`
- Targets: `{"nodeNames":["Cylinder.020_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 12 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 3 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-18.63,-0.86,-7.05]`
- Targets: `{"nodeNames":["Torus.001_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 3 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 1.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-15.33,-0.86,-25.35]`
- Targets: `{"nodeNames":["Torus.001_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 1.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `4`
- Limit: `1 connected walkable component`
- Position (meters): `[-4.373983040952033,-0.8560438594677361,6.444017403342505]`
- Targets: `{"nodeNames":["Cube.011","Cube.011_0","Cube.001"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected. Nearest component centers: \[-4.37, -0.86, 6.44\] \(382.14 m²\) and \[-3.84, -4.7, 2.55\] \(138.06 m²\), approximately 5.5 m apart
- Original finding index: 11

### [WARN] `L4_BOTTLENECK`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.45`
- Limit: `0.9`
- Position (meters): `[3.3214408874511694,-0.5974290847778319,-3.483084869384768]`
- Targets: `{"nodeNames":["Sketchfab_model","Root","Cube"]}`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 12
