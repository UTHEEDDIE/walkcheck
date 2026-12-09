# Walkcheck repair report

- Verdict: REJECT
- Source: `model (1).glb`
- Source SHA-256: `91953c084160ac8228fcfa8a3c86124990c56ab5959e4570c21779bbbfb11a77`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 5668
- Draw calls: 7
- Estimated VRAM (MiB): 4.79
- Walkable area (%): 71.76
- Floor openings: 2
- Navigation mesh polygons: 64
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
- Walkable area (%): 71.76
- Navigation mesh polygons: 64
- Input triangles: 5668

## Findings (12)

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.2`
- Limit: `0`
- Position (meters): `[-4.86,3.14,-2.06]`
- Targets: `{"nodeNames":["wood"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 0

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.16`
- Limit: `0`
- Position (meters): `[-5.01,3.13,-1.16]`
- Targets: `{"nodeNames":["wood"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 1

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `1562.9419`
- Limit: `2`
- Targets: `{"nodeNames":["brick","rust","concrete","wood","dark","steel","glass"],"materialNames":["brick","rust","concrete","wood","dark","steel","glass"]}`
- Finding:
> Double-sided surfaces total 1562.9419 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 2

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
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `14 edge(s); 29.1 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[3.83,3.11,2.65]`
- Targets: `{"nodeNames":["concrete"]}`
- Finding:
> Found 14 unguarded edge segment\(s\) on an elevated walkable surface, 29.1 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `9 edge(s); 23.85 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-3.48,3.11,-1.51]`
- Targets: `{"nodeNames":["wood"]}`
- Finding:
> Found 9 unguarded edge segment\(s\) on an elevated walkable surface, 23.85 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `9 edge(s); 22.2 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-3.74,3.12,1.99]`
- Targets: `{"nodeNames":["wood"]}`
- Finding:
> Found 9 unguarded edge segment\(s\) on an elevated walkable surface, 22.2 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `6 edge(s); 16.5 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[4.2,3.11,-1.23]`
- Targets: `{"nodeNames":["rust"]}`
- Finding:
> Found 6 unguarded edge segment\(s\) on an elevated walkable surface, 16.5 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 1.35 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-4.86,2.96,0.17]`
- Targets: `{"nodeNames":["steel"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 1.35 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3`
- Limit: `1 connected walkable component`
- Position (meters): `[-0.05352944237845288,0.023484621823780166,-0.12805790219988225]`
- Targets: `{"nodeNames":["world","brick","wood"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected. Nearest component centers: \[-0.05, 0.02, -0.13\] \(60.48 m²\) and \[3.8, 3.19, -0.32\] \(12.48 m²\), approximately 4.99 m apart
- Original finding index: 9

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3.14`
- Limit: `0.35`
- Position (meters): `[-4.86,0.1,-2.06]`
- Targets: `{"nodeNames":["world","brick","wood"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 10

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3.13`
- Limit: `0.35`
- Position (meters): `[-5.01,0.1,-1.16]`
- Targets: `{"nodeNames":["world","brick","wood"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 11
