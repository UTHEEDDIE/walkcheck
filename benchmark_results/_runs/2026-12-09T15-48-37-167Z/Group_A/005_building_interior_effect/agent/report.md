# Walkcheck repair report

- Verdict: REJECT
- Source: `building__interior_effect.glb`
- Source SHA-256: `fdd104774c6ef55205382aa547edb25a4bc54792d31d86ce84b6a16c2edc763e`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 42776
- Draw calls: 25
- Estimated VRAM (MiB): 12.94
- Walkable area (%): 20.37
- Floor openings: 1
- Navigation mesh polygons: 433
- Largest texture (px): 2048
- Scene bounds size (m): `[40.16,32.7,40.16]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 20.37
- Navigation mesh polygons: 433
- Input triangles: 42776

## Findings (11)

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `32.6959`
- Limit: `30`
- Targets: `{"nodeNames":["pCylinder1_lambert11_0","pCylinder2_lambert11_0","pCylinder3_lambert11_0","pPlane7_lambert2_0","pPlane5_lambert2_0"],"nodeBounds":[{"name":"pCylinder1_lambert11_0","path":"Sketchfab_model/d5e371073f1a47ad8f962d1ff527d876.fbx/RootNode/pCylinder1/pCylinder1_lambert11_0","min":[12.55,-15.32,-1.54],"max":[15.7,15.77,1.57],"position":[14.12,0.23,0.02],"size":[3.15,31.1,3.11]},{"name":"pCylinder2_lambert11_0","path":"Sketchfab_model/d5e371073f1a47ad8f962d1ff527d876.fbx/RootNode/pCylinder2/pCylinder2_lambert11_0","min":[12.55,-15.32,-29.8],"max":[15.66,15.77,-26.65],"position":[14.1,0.23,-28.23],"size":[3.11,31.1,3.15]},{"name":"pCylinder3_lambert11_0","path":"Sketchfab_model/d5e371073f1a47ad8f962d1ff527d876.fbx/RootNode/pCylinder3/pCylinder3_lambert11_0","min":[-15.72,-15.32,-29.77],"max":[-12.57,15.77,-26.65],"position":[-14.14,0.23,-28.21],"size":[3.15,31.1,3.11]},{"name":"pPlane7_lambert2_0","path":"Sketchfab_model/d5e371073f1a47ad8f962d1ff527d876.fbx/RootNode/group1/pPlane7/pPlane7_lambert2_0","min":[-14.96,-15.4,-28],"max":[-13.52,15.4,0],"position":[-14.24,0,-14],"size":[1.43,30.8,28]},{"name":"pPlane5_lambert2_0","path":"Sketchfab_model/d5e371073f1a47ad8f962d1ff527d876.fbx/RootNode/group1/pPlane5/pPlane5_lambert2_0","min":[13.52,-15.4,-28],"max":[14.96,15.4,0],"position":[14.24,0,-14],"size":[1.43,30.8,28]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: pCylinder1\_lambert11\_0 \(31.1 m, bbox \[12.55, -15.32, -1.54\]–\[15.7, 15.77, 1.57\]\), pCylinder2\_lambert11\_0 \(31.1 m, bbox \[12.55, -15.32, -29.8\]–\[15.66, 15.77, -26.65\]\), pCylinder3\_lambert11\_0 \(31.1 m, bbox \[-15.72, -15.32, -29.77\]–\[-12.57, 15.77, -26.65\]\), pPlane7\_lambert2\_0 \(30.8 m, bbox \[-14.96, -15.4, -28\]–\[-13.52, 15.4, 0\]\), pPlane5\_lambert2\_0 \(30.8 m, bbox \[13.52, -15.4, -28\]–\[14.96, 15.4, 0\]\).
- Original finding index: 0

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-16.2995`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 16.2995 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+16.2995 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 1

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `143.48`
- Limit: `0`
- Position (meters): `[-0.73,-5.2,-13.85]`
- Targets: `{"nodeNames":["pPlane7_lambert2_0","pPlane1_lambert2_0","pPlane5_lambert2_0","pPlane6_lambert2_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 2

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `16236.6559`
- Limit: `2`
- Targets: `{"nodeNames":["pCube3_lambert5_0","pCube16_lambert12_0","pPlane1_lambert2_0","pPlane7_lambert2_0","pPlane6_lambert2_0","pPlane5_lambert2_0","pPlane3_lambert4_0","pCube2_blinn1_0","pCube4_blinn1_0","pCube5_blinn1_0"],"materialNames":["lambert5","lambert12","lambert2","lambert4","blinn1","lambert6","lambert10","lambert11","lambert9","lambert8"]}`
- Finding:
> Double-sided surfaces total 16236.6559 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 184.2 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[2.36,-2.93,-16.36]`
- Targets: `{"nodeNames":["pPlane7_lambert2_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 184.2 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 75.6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[2.72,12.47,-5.6]`
- Targets: `{"nodeNames":["pCylinder2_lambert11_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 75.6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 70.95 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-7.8,16.4,-17.36]`
- Targets: `{"nodeNames":["pPlane6_lambert2_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 70.95 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 60.45 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-6.71,-5.2,-6.12]`
- Targets: `{"nodeNames":["pPlane1_lambert2_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 60.45 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 53.25 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[14.58,4.75,-13.94]`
- Targets: `{"nodeNames":["pPlane7_lambert2_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 53.25 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `25`
- Limit: `1 connected walkable component`
- Position (meters): `[-0.05801618327954213,-15.199470901489253,-13.874591886174251]`
- Targets: `{"nodeNames":["pCube16","pCube16_lambert12_0","pCube3"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected. Nearest component centers: \[-0.06, -15.2, -13.87\] \(595.4 m²\) and \[-0.71, -15.1, -14.92\] \(87.59 m²\), approximately 1.24 m apart
- Original finding index: 9

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `9.92`
- Limit: `0.35`
- Position (meters): `[-0.73,-15.02,-13.85]`
- Targets: `{"nodeNames":["pCube16","pCube16_lambert12_0","pCube3"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 10
