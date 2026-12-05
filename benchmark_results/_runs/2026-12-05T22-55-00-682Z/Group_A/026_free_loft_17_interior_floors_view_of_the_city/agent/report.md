# Walkcheck repair report

- Verdict: REJECT
- Source: `free_loft_17_interior_floors_view_of_the_city..glb`
- Source SHA-256: `741e899b8a925e6886e07dc2e171791bb99e50b1f7b2a67d00fc7e939298def3`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 45420
- Draw calls: 119
- Estimated VRAM (MiB): 22.17
- Walkable area (%): 32.49
- Floor openings: 0
- Navigation mesh polygons: 128
- Largest texture (px): 1024
- Scene bounds size (m): `[37.19,19.26,33.93]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 32.49
- Navigation mesh polygons: 128
- Input triangles: 45308

## Findings (11)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `119`
- Limit: `80`
- Targets: `{"nodeNames":["Cube_Material.003_0","Cube.001_Material.003_0","Cube.002_Material.003_0","Cube.003_Material.003_0","Cube.004_Material.003_0"],"materialNames":["Material.020","Material.022","Material.003","Material.024","Material.002","Material.023","Material.001","Material.011","Material.021","Material.025"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Cube\_Material.003\_0 \(1 primitives\), Cube.001\_Material.003\_0 \(1 primitives\), Cube.002\_Material.003\_0 \(1 primitives\), Cube.003\_Material.003\_0 \(1 primitives\), Cube.004\_Material.003\_0 \(1 primitives\). Top materials by primitive count: Material.020 \(20\), Material.022 \(16\), Material.003 \(12\), Material.024 \(9\), Material.002 \(7\). Merge enough groups to save at least 39 draw calls.
- Original finding index: 0

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-8.6481`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 8.6481 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+8.6481 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 1

### [ERROR] `L4_BOTTLENECK`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.22`
- Limit: `0.9`
- Position (meters): `[-1.8044481574150797,0.05189665690577705,4.8217682901415735]`
- Targets: `{"nodeNames":["Plane.008","Plane.008_Material.006_0","node_0_S-Remesh.006"]}`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 2

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `5288.4805`
- Limit: `10`
- Targets: `{"nodeNames":["Cube_Material.003_0","Cube.006_Material.001_0","Cube.008_Material.002_0","Cube.009_Material.001_0","Cube.011_Material.003_0","Cube.012_Material.003_0","Cube.014_Material.003_0","Cube.040_Material.023_0","Cube.040_Material.024_0","Cube.041_Material.025_0"],"materialNames":["Material.003","Material.001","Material.002","Material.023","Material.024","Material.025","Material.026","Material.027","Material.028","Material.029"]}`
- Finding:
> Double-sided surfaces total 5288.4805 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 3

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 62.7 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[3.46,2.67,1.7]`
- Targets: `{"nodeNames":["node_0_S-Remesh.006_Material.011_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 62.7 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `6 edge(s); 35.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-16.95,5.22,-17.15]`
- Targets: `{"nodeNames":["Cube_Material.003_0"]}`
- Finding:
> Found 6 unguarded edge segment\(s\) on an elevated walkable surface, 35.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 28.35 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[4.99,8.66,-20.35]`
- Targets: `{"nodeNames":["Cube.010_Material.003_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 28.35 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 21.75 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-12.77,5.55,-18.26]`
- Targets: `{"nodeNames":["Cube.004_Material.003_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 21.75 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 20.7 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[8.09,6.07,-9.7]`
- Targets: `{"nodeNames":["Cylinder.001_Material.004_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 20.7 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `24`
- Limit: `1 connected walkable component`
- Position (meters): `[6.4404714751911225,8.351896656905778,-20.92312263982397]`
- Targets: `{"nodeNames":["Plane.029","Plane.029_Material.032_0","Cube.011"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[6.44, 8.35, -20.92\] \(0.75 m²\) and \[4.74, 9.61, -20.27\] \(0.61 m²\), approximately 2.22 m apart
- Original finding index: 10
