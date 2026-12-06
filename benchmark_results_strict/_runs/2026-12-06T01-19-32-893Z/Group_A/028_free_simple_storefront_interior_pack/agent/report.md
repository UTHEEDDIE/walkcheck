# Walkcheck repair report

- Verdict: REJECT
- Source: `free_simple_storefront_interior_pack.glb`
- Source SHA-256: `1eea458d29d0b0bb95b29cf132fedef05ee0e9fc7f6a88f25a0c7f84f0a742d6`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 4777
- Draw calls: 3
- Estimated VRAM (MiB): 5.53
- Walkable area (%): 90.15
- Floor openings: 0
- Navigation mesh polygons: 165
- Largest texture (px): 2048
- Scene bounds size (m): `[58.62,58.62,30.55]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 90.15
- Navigation mesh polygons: 165
- Input triangles: 4777

## Findings (14)

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `58.622`
- Limit: `50`
- Targets: `{"nodeNames":["Cube.002_Background_0","Cube_Interiors_0","HUMAN_HUMAN_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `58.622`
- Limit: `30`
- Targets: `{"nodeNames":["Cube.002_Background_0","Cube_Interiors_0","HUMAN_HUMAN_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-9.614`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 9.614 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+9.614 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 2

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[9.89369317012222,49.086043285626275,-15.046715397369857]`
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

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `14982.5715`
- Limit: `10`
- Targets: `{"nodeNames":["Cube_Interiors_0","Cube.002_Background_0"],"materialNames":["Interiors","Background"]}`
- Finding:
> Double-sided surfaces total 14982.5715 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 6

### [WARN] `L2_BOUNDS_OUTLIER`

- Layer: `L2`
- Agent: `—`
- Measured: `2`
- Limit: `0 nodes outside the compact geometry bounds`
- Position (meters): `[1.98,19.7,-15.06]`
- Finding:
> A small amount of geometry expands the scene bounds away from the compact asset.
- Suggested fix:
> Review the listed nodes; distant cameras, background meshes, and accidental exports often cause this pattern.
>
> Nodes and coordinates: Cube.002\_Background\_0 at \[1.98, 19.7, -15.06\] \(130 triangles\); Cube\_Interiors\_0 at \[1.13, 20.65, -2.28\] \(238 triangles\)
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 178.08 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[2.01,49.01,-15.03]`
- Targets: `{"nodeNames":["Cube.002_Background_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 178.08 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 23.16 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[16.56,25.02,0.21]`
- Targets: `{"nodeNames":["Cube.002_Background_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 23.16 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 21 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-3.9,25.02,0.21]`
- Targets: `{"nodeNames":["Cube.002_Background_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 21 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 19.92 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[17.49,13.59,0.21]`
- Targets: `{"nodeNames":["Cube_Interiors_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 19.92 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 17.28 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-14.53,12.44,0.21]`
- Targets: `{"nodeNames":["HUMAN_HUMAN_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 17.28 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `20`
- Limit: `1 connected walkable component`
- Position (meters): `[-23.85030682987778,10.186043285626269,-0.5747153973698609]`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-23.85, 10.19, -0.57\] \(2.25 m²\) and \[-19.17, 10.19, -0.57\] \(2.25 m²\), approximately 4.68 m apart
- Original finding index: 13
