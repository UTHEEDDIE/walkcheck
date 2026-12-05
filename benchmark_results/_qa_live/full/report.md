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

## Findings (21)

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `168.8288`
- Limit: `120`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0","polySurface3488_concrete_02.1_0","polySurface3488_concrete_fine.1_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `175.0736`
- Limit: `80`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0","apartment_02_fine_build_01_0","apartment_02_fine_concrete_02_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `159.6343`
- Limit: `120`
- Targets: `{"nodeNames":["polySurface3488_concrete_fine.1_0","apartment_02_fine_concrete_02_0","apartment_02_fine_concrete_fine_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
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
- Limit: `10`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0","apartment_02_fine_build_01_0","apartment_02_fine_concrete_02_0","apartment_02_fine_concrete_0","polySurface3488_concrete_02.1_0","polySurface3488_concrete_fine.1_0","polySurface3489_concrete_02.2_0","polySurface3489_rooftop_01_0","polySurface3490_concrete_02.3_0","polySurface3490_rooftop_01.1_0"],"materialNames":["concrete_fine","build_01","concrete_02","concrete","concrete_02.1","concrete_fine.1","concrete_02.2","rooftop_01","concrete_02.3","rooftop_01.1"]}`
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
- Position (meters): `[-46.396679687500004,152.69999237060546,73.12037353515622]`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-46.4, 152.7, 73.12\] \(18.63 m²\) and \[-46.4, 150.7, 72.67\] \(10.26 m²\), approximately 2.05 m apart
- Original finding index: 19

### [INFO] `GLTF_NODE_EMPTY`

- Layer: `L0`
- Agent: `—`
- Measured: `NODE_EMPTY`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Empty node encountered.
- Suggested fix:
> Open /nodes/4 in the glTF JSON and review this validator finding.
- Original finding index: 20
