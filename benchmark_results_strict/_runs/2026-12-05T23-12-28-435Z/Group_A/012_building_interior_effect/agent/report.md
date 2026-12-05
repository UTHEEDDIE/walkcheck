# Walkcheck repair report

- Verdict: REJECT
- Source: `building__interior_effect.glb`
- Source SHA-256: `fdd104774c6ef55205382aa547edb25a4bc54792d31d86ce84b6a16c2edc763e`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 42776
- Draw calls: 25
- Estimated VRAM (MiB): 12.94
- Walkable area (%): 20.58
- Floor openings: 1
- Navigation mesh polygons: 578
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
- Walkable area (%): 20.58
- Navigation mesh polygons: 578
- Input triangles: 42776

## Findings (14)

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `32.6959`
- Limit: `30`
- Targets: `{"nodeNames":["pCylinder1_lambert11_0","pCylinder2_lambert11_0","pCylinder3_lambert11_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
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
- Measured: `141.16`
- Limit: `0`
- Position (meters): `[-0.71,-5.2,-13.82]`
- Targets: `{"nodeNames":["pPlane7_lambert2_0","pPlane1_lambert2_0","pPlane6_lambert2_0","pPlane5_lambert2_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 2

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-16.63771301269533,-15.19947167634964,2.6422869873046864]`
- Targets: `{"nodeNames":["pCube9","pCube9_lambert9_0","pCube11"]}`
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
- Measured: `16236.6559`
- Limit: `10`
- Targets: `{"nodeNames":["pPlane1_lambert2_0","pCube2_blinn1_0","pCube1_blinn1_0","pCube4_blinn1_0","pCube5_blinn1_0","pCube6_lambert6_0","pCube7_lambert6_0","pCube10_lambert10_0","pPlane5_lambert2_0","pPlane6_lambert2_0"],"materialNames":["lambert2","blinn1","lambert6","lambert10","lambert4","lambert5","lambert8","lambert9","lambert11","lambert12"]}`
- Finding:
> Double-sided surfaces total 16236.6559 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 184.56 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[2.36,-2.93,-16.35]`
- Targets: `{"nodeNames":["pPlane7_lambert2_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 184.56 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 75.84 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[2.74,12.47,-5.59]`
- Targets: `{"nodeNames":["pCylinder2_lambert11_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 75.84 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 70.68 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-7.77,16.4,-17.38]`
- Targets: `{"nodeNames":["pPlane6_lambert2_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 70.68 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 60.24 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-6.69,-5.2,-6.13]`
- Targets: `{"nodeNames":["pPlane1_lambert2_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 60.24 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 50.76 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-5.9,2.27,-15.52]`
- Targets: `{"nodeNames":["pPlane5_lambert2_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 50.76 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `27`
- Limit: `1 connected walkable component`
- Position (meters): `[-0.05247513219926698,-15.19947167634965,-13.898663637364578]`
- Targets: `{"nodeNames":["pCube16","pCube16_lambert12_0","pCube3"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-0.05, -15.2, -13.9\] \(625.87 m²\) and \[-1.06, -15.1, -15.17\] \(95.06 m²\), approximately 1.62 m apart
- Original finding index: 12

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `9.92`
- Limit: `0.35`
- Position (meters): `[-0.71,-15.02,-13.82]`
- Targets: `{"nodeNames":["pCube16","pCube16_lambert12_0","pCube3"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 13
