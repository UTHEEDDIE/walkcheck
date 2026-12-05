# Walkcheck repair report

- Verdict: REJECT
- Source: `pool_room_furniture_scene_-_for_client.glb`
- Source SHA-256: `56264d1b1384aebae9b20676ee49ad523c53bd932d85911f3ffab02635b56be1`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 347849
- Draw calls: 35
- Estimated VRAM (MiB): 24.77
- Walkable area (%): 48.15
- Floor openings: 0
- Navigation mesh polygons: 156
- Largest texture (px): 2048
- Scene bounds size (m): `[45.79,19.36,52.4]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 48.15
- Navigation mesh polygons: 156
- Input triangles: 347849

## Findings (17)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `347849`
- Limit: `150000`
- Targets: `{"nodeNames":["Cube.011_0","Cylinder.021_0","Cylinder.038_0","Cylinder.020_0","Cube.001_1"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Cube.011\_0 \(101,250 tris\), Cylinder.021\_0 \(55,296 tris\), Cylinder.038\_0 \(55,296 tris\), Cylinder.020\_0 \(25,600 tris\), Cube.001\_1 \(18,976 tris\).
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `52.3954`
- Limit: `50`
- Targets: `{"nodeNames":["Cube_0","Plane.005_0","Cube_2"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-4.7974`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 4.7974 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+4.7974 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 2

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
- Original finding index: 3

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
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Cube\_2: 100% exposed \(89.7 / 89.7 m²\), node center \[-6.8, -2.63, 1.89\], sample points \[-2.46, -2.15, -3.39\], \[0.46, -3.44, -3.39\], \[-11.14, -2.15, 1.36\], \[-11.45, -3.44, -1.26\], \[-9.53, -2.15, -3.39\].
- Original finding index: 4

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[2.845192566766746,-1.1974289106619387,5.915041292731767]`
- Targets: `{"nodeNames":["Cube.007","Cube.007_0","Sketchfab_model"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 5

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 6

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 7

### [ERROR] `L4_BOTTLENECK`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.24`
- Limit: `0.9`
- Position (meters): `[-13.474807433233256,-0.49742891066193895,-6.844958707268233]`
- Targets: `{"nodeNames":["Cylinder.010","Cylinder.010_0","Circle"]}`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 8

### [WARN] `GLTF_MESH_PRIMITIVE_GENERATED_TANGENT_SPACE`

- Layer: `L0`
- Agent: `—`
- Measured: `4`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Material requires a tangent space but the mesh primitive does not provide it. Runtime-generated tangent space may be non-portable across implementations. \(repeated 4 times\).
- Suggested fix:
> Review up to five affected glTF JSON paths: /meshes/5/primitives/0/material, /meshes/6/primitives/0/material, /meshes/7/primitives/0/material, /meshes/8/primitives/0/material.
- Original finding index: 9

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `4468.4424`
- Limit: `10`
- Targets: `{"nodeNames":["Cube.001_1","Plane.005_0","Cube.002_0","Cube.014_0","Cube.015_0","Cube.010_0","Plane.009_0","Cylinder.010_0","Cube.012_0","Cube.013_0"],"materialNames":["Sofa_Wool_Fabric","Material.012","Picket_Paint.002","Material.014","Vase.001","Root","Cream_Paint","Glass","Window_Trim","Pool_Tile"]}`
- Finding:
> Double-sided surfaces total 4468.4424 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 33.36 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-2.78,-1.34,5.73]`
- Targets: `{"nodeNames":["Cube.003_1"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 33.36 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 18.24 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-1.89,-0.86,-16.32]`
- Targets: `{"nodeNames":["Torus.001_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 18.24 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 15.36 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-4.35,-0.87,8.81]`
- Targets: `{"nodeNames":["Cube.004_1"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 15.36 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 13

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 12.12 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[3.39,-0.69,2.7]`
- Targets: `{"nodeNames":["Cylinder.020_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 12.12 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 14

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `4 edge(s); 8.52 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-17.98,0.84,-22.78]`
- Targets: `{"nodeNames":["Cube.001_1"]}`
- Finding:
> Found 4 unguarded edge segment\(s\) on an elevated walkable surface, 8.52 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 15

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `10`
- Limit: `1 connected walkable component`
- Position (meters): `[-16.054807433233258,-0.7974289106619389,-2.044958707268236]`
- Targets: `{"nodeNames":["Cylinder.010","Cylinder.010_0","Torus.001"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-16.05, -0.8, -2.04\] \(9.85 m²\) and \[-13.31, 0.32, -2.67\] \(1.36 m²\), approximately 3.03 m apart
- Original finding index: 16
