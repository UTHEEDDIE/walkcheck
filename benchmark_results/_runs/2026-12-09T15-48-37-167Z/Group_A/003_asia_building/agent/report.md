# Walkcheck repair report

- Verdict: REJECT
- Source: `asia_building.glb`
- Source SHA-256: `43805d60cb619b8144c8b3073e28747ef6ab2dd77ff9d5471b48dd7ded746694`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 14336
- Draw calls: 53
- Estimated VRAM (MiB): 7.37
- Walkable area (%): 30.28
- Floor openings: 10
- Navigation mesh polygons: 2038
- Largest texture (px): 1024
- Scene bounds size (m): `[168.83,175.07,159.63]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 30.28
- Navigation mesh polygons: 2038
- Input triangles: 14336

## Findings (20)

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `168.8288`
- Limit: `120`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0","polySurface3488_concrete_02.1_0","polySurface3488_concrete_fine.1_0","apartment_02_fine_concrete_02_0","apartment_02_fine_build_01_0"],"nodeBounds":[{"name":"apartment_02_fine_concrete_fine_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/apartment_02_fine_concrete_fine_0","min":[-81.35,0,-71.13],"max":[81.35,148.3,71.13],"position":[0,74.15,0],"size":[162.69,148.3,142.25]},{"name":"polySurface3488_concrete_02.1_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/polySurface3488/polySurface3488_concre…","min":[-80.51,154.54,-71.13],"max":[80.51,165.95,71.13],"position":[0,160.25,0],"size":[161.03,11.41,142.25]},{"name":"polySurface3488_concrete_fine.1_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/polySurface3488/polySurface3488_concre…","min":[-80.51,148.16,-71.28],"max":[80.51,165.95,71.25],"position":[0,157.06,-0.01],"size":[161.03,17.8,142.53]},{"name":"apartment_02_fine_concrete_02_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/apartment_02_fine_concrete_02_0","min":[-81.35,32.22,-71.13],"max":[79.68,144.17,71.13],"position":[-0.83,88.19,0],"size":[161.03,111.95,142.25]},{"name":"apartment_02_fine_build_01_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/apartment_02_fine_build_01_0","min":[-74.26,0,-63.98],"max":[72.99,144.17,65.14],"position":[-0.63,72.08,0.58],"size":[147.25,144.17,129.12]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: apartment\_02\_fine\_concrete\_fine\_0 \(162.69 m, bbox \[-81.35, 0, -71.13\]–\[81.35, 148.3, 71.13\]\), polySurface3488\_concrete\_02.1\_0 \(161.03 m, bbox \[-80.51, 154.54, -71.13\]–\[80.51, 165.95, 71.13\]\), polySurface3488\_concrete\_fine.1\_0 \(161.03 m, bbox \[-80.51, 148.16, -71.28\]–\[80.51, 165.95, 71.25\]\), apartment\_02\_fine\_concrete\_02\_0 \(161.03 m, bbox \[-81.35, 32.22, -71.13\]–\[79.68, 144.17, 71.13\]\), apartment\_02\_fine\_build\_01\_0 \(147.25 m, bbox \[-74.26, 0, -63.98\]–\[72.99, 144.17, 65.14\]\).
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `175.0736`
- Limit: `80`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0","apartment_02_fine_build_01_0","apartment_02_fine_concrete_02_0","apartment_02_fine_concrete_0","polySurface3489_concrete_02.2_0"],"nodeBounds":[{"name":"apartment_02_fine_concrete_fine_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/apartment_02_fine_concrete_fine_0","min":[-81.35,0,-71.13],"max":[81.35,148.3,71.13],"position":[0,74.15,0],"size":[162.69,148.3,142.25]},{"name":"apartment_02_fine_build_01_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/apartment_02_fine_build_01_0","min":[-74.26,0,-63.98],"max":[72.99,144.17,65.14],"position":[-0.63,72.08,0.58],"size":[147.25,144.17,129.12]},{"name":"apartment_02_fine_concrete_02_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/apartment_02_fine_concrete_02_0","min":[-81.35,32.22,-71.13],"max":[79.68,144.17,71.13],"position":[-0.83,88.19,0],"size":[161.03,111.95,142.25]},{"name":"apartment_02_fine_concrete_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/apartment_02_fine_concrete_0","min":[58.92,32.22,-11.51],"max":[72.97,144.08,11.43],"position":[65.95,88.15,-0.04],"size":[14.05,111.86,22.95]},{"name":"polySurface3489_concrete_02.2_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/polySurface3489/polySurface3489_concre…","min":[-38.38,154.08,12.28],"max":[38.38,175.07,56.47],"position":[0,164.58,34.37],"size":[76.75,21,44.2]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: apartment\_02\_fine\_concrete\_fine\_0 \(148.3 m, bbox \[-81.35, 0, -71.13\]–\[81.35, 148.3, 71.13\]\), apartment\_02\_fine\_build\_01\_0 \(144.17 m, bbox \[-74.26, 0, -63.98\]–\[72.99, 144.17, 65.14\]\), apartment\_02\_fine\_concrete\_02\_0 \(111.95 m, bbox \[-81.35, 32.22, -71.13\]–\[79.68, 144.17, 71.13\]\), apartment\_02\_fine\_concrete\_0 \(111.86 m, bbox \[58.92, 32.22, -11.51\]–\[72.97, 144.08, 11.43\]\), polySurface3489\_concrete\_02.2\_0 \(21 m, bbox \[-38.38, 154.08, 12.28\]–\[38.38, 175.07, 56.47\]\).
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `159.6343`
- Limit: `120`
- Targets: `{"nodeNames":["polySurface3488_concrete_fine.1_0","apartment_02_fine_concrete_02_0","apartment_02_fine_concrete_fine_0","polySurface3488_concrete_02.1_0","apartment_02_fine_build_01_0"],"nodeBounds":[{"name":"polySurface3488_concrete_fine.1_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/polySurface3488/polySurface3488_concre…","min":[-80.51,148.16,-71.28],"max":[80.51,165.95,71.25],"position":[0,157.06,-0.01],"size":[161.03,17.8,142.53]},{"name":"apartment_02_fine_concrete_02_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/apartment_02_fine_concrete_02_0","min":[-81.35,32.22,-71.13],"max":[79.68,144.17,71.13],"position":[-0.83,88.19,0],"size":[161.03,111.95,142.25]},{"name":"apartment_02_fine_concrete_fine_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/apartment_02_fine_concrete_fine_0","min":[-81.35,0,-71.13],"max":[81.35,148.3,71.13],"position":[0,74.15,0],"size":[162.69,148.3,142.25]},{"name":"polySurface3488_concrete_02.1_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/polySurface3488/polySurface3488_concre…","min":[-80.51,154.54,-71.13],"max":[80.51,165.95,71.13],"position":[0,160.25,0],"size":[161.03,11.41,142.25]},{"name":"apartment_02_fine_build_01_0","path":"Sketchfab_model/build_001.fbx/RootNode/apartment_02_fine/apartment_02_fine_build_01_0","min":[-74.26,0,-63.98],"max":[72.99,144.17,65.14],"position":[-0.63,72.08,0.58],"size":[147.25,144.17,129.12]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: polySurface3488\_concrete\_fine.1\_0 \(142.53 m, bbox \[-80.51, 148.16, -71.28\]–\[80.51, 165.95, 71.25\]\), apartment\_02\_fine\_concrete\_02\_0 \(142.25 m, bbox \[-81.35, 32.22, -71.13\]–\[79.68, 144.17, 71.13\]\), apartment\_02\_fine\_concrete\_fine\_0 \(142.25 m, bbox \[-81.35, 0, -71.13\]–\[81.35, 148.3, 71.13\]\), polySurface3488\_concrete\_02.1\_0 \(142.25 m, bbox \[-80.51, 154.54, -71.13\]–\[80.51, 165.95, 71.13\]\), apartment\_02\_fine\_build\_01\_0 \(129.12 m, bbox \[-74.26, 0, -63.98\]–\[72.99, 144.17, 65.14\]\).
- Original finding index: 2

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13.86`
- Limit: `0`
- Position (meters): `[-76.06,32.31,-65.58]`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 3

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13.77`
- Limit: `0`
- Position (meters): `[-75.9,32.31,65.72]`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 4

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13.86`
- Limit: `0`
- Position (meters): `[-76.06,56.43,-65.58]`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 5

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13.77`
- Limit: `0`
- Position (meters): `[-75.9,56.43,65.72]`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 6

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13.86`
- Limit: `0`
- Position (meters): `[-76.06,80.37,-65.58]`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 7

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13.77`
- Limit: `0`
- Position (meters): `[-75.9,80.37,65.72]`
- Targets: `{"nodeNames":["apartment_02_fine_build_01_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 8

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13.86`
- Limit: `0`
- Position (meters): `[-76.06,104.3,-65.58]`
- Targets: `{"nodeNames":["polySurface3489_concrete_02.2_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 9

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13.77`
- Limit: `0`
- Position (meters): `[-75.9,104.3,65.72]`
- Targets: `{"nodeNames":["group26_rooftop_01.8_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 10

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13.86`
- Limit: `0`
- Position (meters): `[-76.06,128.42,-65.58]`
- Targets: `{"nodeNames":["polySurface3489_concrete_02.2_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 11

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13.77`
- Limit: `0`
- Position (meters): `[-75.9,128.42,65.72]`
- Targets: `{"nodeNames":["group26_rooftop_01.8_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 12

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `232018.8237`
- Limit: `2`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0","apartment_02_fine_build_01_0","apartment_02_fine_concrete_02_0","polySurface3488_concrete_02.1_0","polySurface3488_concrete_fine.1_0","polySurface3490_concrete_02.3_0","polySurface3489_concrete_02.2_0","pPlane197_3_rooftop_01.37_0","pPlane197_2_rooftop_01.22_0","pPlane197_rooftop_01.7_0"],"materialNames":["concrete_fine","build_01","concrete_02","concrete_02.1","concrete_fine.1","concrete_02.3","concrete_02.2","rooftop_01.37","rooftop_01.22","rooftop_01.7"]}`
- Finding:
> Double-sided surfaces total 232018.8237 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 13

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 132.3 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[76.25,42.43,35.93]`
- Targets: `{"nodeNames":["pPlane201_2_rooftop_01.27_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 132.3 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 14

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 117.9 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[79.18,101.92,-38.05]`
- Targets: `{"nodeNames":["pPlane197_3_rooftop_01.37_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 117.9 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 15

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 86.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[69.85,28.66,0.07]`
- Targets: `{"nodeNames":["pPlane201_rooftop_01.12_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 86.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 16

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 77.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[79.75,65.22,27.39]`
- Targets: `{"nodeNames":["pPlane201_2_rooftop_01.27_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 77.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 17

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 69.3 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-13.77,49.78,-68.59]`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 69.3 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 18

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `103`
- Limit: `1 connected walkable component`
- Position (meters): `[-46.396679687500004,152.69999237060546,73.12037353515625]`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected. Nearest component centers: \[-46.4, 152.7, 73.12\] \(18.63 m²\) and \[-46.4, 150.7, 72.67\] \(10.26 m²\), approximately 2.05 m apart
- Original finding index: 19
