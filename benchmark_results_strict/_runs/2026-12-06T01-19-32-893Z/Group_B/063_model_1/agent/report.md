# Walkcheck repair report

- Verdict: REJECT
- Source: `model (1).glb`
- Source SHA-256: `91953c084160ac8228fcfa8a3c86124990c56ab5959e4570c21779bbbfb11a77`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 5668
- Draw calls: 7
- Estimated VRAM (MiB): 4.79
- Walkable area (%): 71.83
- Floor openings: 5
- Navigation mesh polygons: 85
- Largest texture (px): 512
- Scene bounds size (m): `[12.28,7.95,10.28]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 71.83
- Navigation mesh polygons: 85
- Input triangles: 5668

## Findings (21)

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.29`
- Limit: `0`
- Position (meters): `[-4.46,3.12,-2.32]`
- Targets: `{"nodeNames":["wood"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 0

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.17`
- Limit: `0`
- Position (meters): `[-4.94,3.14,-2.08]`
- Targets: `{"nodeNames":["wood"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 1

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.19`
- Limit: `0`
- Position (meters): `[4.84,3.13,-1.48]`
- Targets: `{"nodeNames":["rust","concrete"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 2

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.14`
- Limit: `0`
- Position (meters): `[-5.06,3.13,-1.12]`
- Targets: `{"nodeNames":["wood"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 3

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.14`
- Limit: `0`
- Position (meters): `[5.02,3.13,1.4]`
- Targets: `{"nodeNames":["concrete","steel"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 4

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-3.779999866485596,0.01999999880790715,-2.739999866485596]`
- Targets: `{"nodeNames":["world","brick","wood"]}`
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

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `1562.9419`
- Limit: `10`
- Targets: `{"nodeNames":["brick","wood","rust","concrete","dark"],"materialNames":["brick","wood","rust","concrete","dark"]}`
- Finding:
> Double-sided surfaces total 1562.9419 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 8

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.28`
- Limit: `0.25`
- Targets: `{"nodeNames":["world"]}`
- Finding:
> The scene bottom is 0.28 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.28 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `18 edge(s); 37.68 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-3.82,3.11,1.61]`
- Targets: `{"nodeNames":["wood"]}`
- Finding:
> Found 18 unguarded edge segment\(s\) on an elevated walkable surface, 37.68 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `16 edge(s); 35.88 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[4.29,3.12,2.47]`
- Targets: `{"nodeNames":["concrete"]}`
- Finding:
> Found 16 unguarded edge segment\(s\) on an elevated walkable surface, 35.88 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `14 edge(s); 31.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-3.57,3.1,-2.25]`
- Targets: `{"nodeNames":["wood"]}`
- Finding:
> Found 14 unguarded edge segment\(s\) on an elevated walkable surface, 31.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `9 edge(s); 23.76 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[3.92,3.12,-1.92]`
- Targets: `{"nodeNames":["rust"]}`
- Finding:
> Found 9 unguarded edge segment\(s\) on an elevated walkable surface, 23.76 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 13

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `5 edge(s); 12.24 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[3.05,3.08,-3.31]`
- Targets: `{"nodeNames":["wood"]}`
- Finding:
> Found 5 unguarded edge segment\(s\) on an elevated walkable surface, 12.24 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 14

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `4`
- Limit: `1 connected walkable component`
- Position (meters): `[-4.013459942531222,3.182693281444155,-0.2844713493753297]`
- Targets: `{"nodeNames":["world","brick","wood"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-4.01, 3.18, -0.28\] \(11.36 m²\) and \[-2.68, 3.21, 3.96\] \(0.55 m²\), approximately 4.45 m apart
- Original finding index: 15

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3.12`
- Limit: `0.35`
- Position (meters): `[-4.46,0.1,-2.32]`
- Targets: `{"nodeNames":["world","brick","wood"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 16

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3.14`
- Limit: `0.35`
- Position (meters): `[-4.94,0.1,-2.08]`
- Targets: `{"nodeNames":["world","brick","wood"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 17

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3.13`
- Limit: `0.35`
- Position (meters): `[4.84,0.1,-1.48]`
- Targets: `{"nodeNames":["world","brick","wood"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 18

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3.13`
- Limit: `0.35`
- Position (meters): `[-5.06,0.1,-1.12]`
- Targets: `{"nodeNames":["world","brick","wood"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 19

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3.13`
- Limit: `0.35`
- Position (meters): `[5.02,0.1,1.4]`
- Targets: `{"nodeNames":["world","brick","wood"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 20
