# Walkcheck repair report

- Verdict: REJECT
- Source: `free_simple_storefront_interior_pack.glb`
- Source SHA-256: `1eea458d29d0b0bb95b29cf132fedef05ee0e9fc7f6a88f25a0c7f84f0a742d6`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 4777
- Draw calls: 3
- Estimated VRAM (MiB): 5.53
- Walkable area (%): 91.61
- Floor openings: 0
- Navigation mesh polygons: 141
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
- Walkable area (%): 91.61
- Navigation mesh polygons: 141
- Input triangles: 4777

## Findings (11)

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `58.622`
- Limit: `50`
- Targets: `{"nodeNames":["Cube.002_Background_0","Cube_Interiors_0","HUMAN_HUMAN_0"],"nodeBounds":[{"name":"Cube.002_Background_0","path":"Sketchfab_model/SIMPLE INTERIORS.fbx/RootNode/Cube.002/Cube.002_Background_0","min":[-27.33,-9.61,-30.33],"max":[31.29,49.01,0.21],"position":[1.98,19.7,-15.06],"size":[58.62,58.62,30.55]},{"name":"Cube_Interiors_0","path":"Sketchfab_model/SIMPLE INTERIORS.fbx/RootNode/Cube/Cube_Interiors_0","min":[-25.81,10.15,-4.77],"max":[28.08,31.15,0.21],"position":[1.13,20.65,-2.28],"size":[53.89,21,4.98]},{"name":"HUMAN_HUMAN_0","path":"Sketchfab_model/SIMPLE INTERIORS.fbx/RootNode/HUMAN/HUMAN_HUMAN_0","min":[7.48,10.15,-1.34],"max":[8.14,11.85,-1.02],"position":[7.81,11,-1.18],"size":[0.66,1.7,0.32]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: Cube.002\_Background\_0 \(58.62 m, bbox \[-27.33, -9.61, -30.33\]–\[31.29, 49.01, 0.21\]\), Cube\_Interiors\_0 \(53.89 m, bbox \[-25.81, 10.15, -4.77\]–\[28.08, 31.15, 0.21\]\), HUMAN\_HUMAN\_0 \(0.66 m, bbox \[7.48, 10.15, -1.34\]–\[8.14, 11.85, -1.02\]\).
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `58.622`
- Limit: `30`
- Targets: `{"nodeNames":["Cube.002_Background_0","Cube_Interiors_0","HUMAN_HUMAN_0"],"nodeBounds":[{"name":"Cube.002_Background_0","path":"Sketchfab_model/SIMPLE INTERIORS.fbx/RootNode/Cube.002/Cube.002_Background_0","min":[-27.33,-9.61,-30.33],"max":[31.29,49.01,0.21],"position":[1.98,19.7,-15.06],"size":[58.62,58.62,30.55]},{"name":"Cube_Interiors_0","path":"Sketchfab_model/SIMPLE INTERIORS.fbx/RootNode/Cube/Cube_Interiors_0","min":[-25.81,10.15,-4.77],"max":[28.08,31.15,0.21],"position":[1.13,20.65,-2.28],"size":[53.89,21,4.98]},{"name":"HUMAN_HUMAN_0","path":"Sketchfab_model/SIMPLE INTERIORS.fbx/RootNode/HUMAN/HUMAN_HUMAN_0","min":[7.48,10.15,-1.34],"max":[8.14,11.85,-1.02],"position":[7.81,11,-1.18],"size":[0.66,1.7,0.32]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: Cube.002\_Background\_0 \(58.62 m, bbox \[-27.33, -9.61, -30.33\]–\[31.29, 49.01, 0.21\]\), Cube\_Interiors\_0 \(21 m, bbox \[-25.81, 10.15, -4.77\]–\[28.08, 31.15, 0.21\]\), HUMAN\_HUMAN\_0 \(1.7 m, bbox \[7.48, 10.15, -1.34\]–\[8.14, 11.85, -1.02\]\).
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

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `14982.5715`
- Limit: `2`
- Targets: `{"nodeNames":["Cube.002_Background_0","Cube_Interiors_0","HUMAN_HUMAN_0"],"materialNames":["Background","Interiors","HUMAN"]}`
- Finding:
> Double-sided surfaces total 14982.5715 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 3

### [WARN] `L2_BOUNDS_OUTLIER`

- Layer: `L2`
- Agent: `—`
- Measured: `2`
- Limit: `0 nodes outside the compact geometry bounds`
- Position (meters): `[1.98,19.7,-15.06]`
- Targets: `{"nodeNames":["Cube.002_Background_0","Cube_Interiors_0"],"nodeBounds":[{"name":"Cube.002_Background_0","path":"Sketchfab_model/SIMPLE INTERIORS.fbx/RootNode/Cube.002/Cube.002_Background_0","min":[-27.33,-9.61,-30.33],"max":[31.29,49.01,0.21],"position":[1.98,19.7,-15.06],"size":[58.62,58.62,30.55]},{"name":"Cube_Interiors_0","path":"Sketchfab_model/SIMPLE INTERIORS.fbx/RootNode/Cube/Cube_Interiors_0","min":[-25.81,10.15,-4.77],"max":[28.08,31.15,0.21],"position":[1.13,20.65,-2.28],"size":[53.89,21,4.98]}]}`
- Finding:
> A small amount of geometry expands the scene bounds away from the compact asset.
- Suggested fix:
> Review the listed nodes; distant cameras, background meshes, and accidental exports often cause this pattern. Nodes and coordinates: Cube.002\_Background\_0 at \[1.98, 19.7, -15.06\] \(130 triangles\); Cube\_Interiors\_0 at \[1.13, 20.65, -2.28\] \(238 triangles\)
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 177.9 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[1.99,49.01,-15.03]`
- Targets: `{"nodeNames":["Cube.002_Background_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 177.9 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 22.95 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[16.58,25.02,0.19]`
- Targets: `{"nodeNames":["Cube.002_Background_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 22.95 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 21 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-3.93,25.02,0.19]`
- Targets: `{"nodeNames":["Cube.002_Background_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 21 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 19.95 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[17.48,13.59,0.19]`
- Targets: `{"nodeNames":["Cube_Interiors_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 19.95 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 17.25 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-14.56,12.44,0.19]`
- Targets: `{"nodeNames":["HUMAN_HUMAN_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 17.25 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `20`
- Limit: `1 connected walkable component`
- Position (meters): `[-23.805307006835935,10.186043548583985,-0.5597148895263685]`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected. Nearest component centers: \[-23.81, 10.19, -0.56\] \(1.28 m²\) and \[-19.16, 10.19, -0.56\] \(1.28 m²\), approximately 4.65 m apart
- Original finding index: 10
