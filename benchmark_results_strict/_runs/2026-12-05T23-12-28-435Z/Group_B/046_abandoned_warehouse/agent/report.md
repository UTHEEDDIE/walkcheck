# Walkcheck repair report

- Verdict: REJECT
- Source: `abandoned_warehouse.glb`
- Source SHA-256: `3a52ed20d55307409d422b69364fd43228177633d8d7b2847bfd581ed9f335bf`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 86568
- Draw calls: 14
- Estimated VRAM (MiB): 1.65
- Walkable area (%): 83.5
- Floor openings: 2
- Navigation mesh polygons: 167
- Largest texture (px): 0
- Scene bounds size (m): `[19,11.31,14]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 83.5
- Navigation mesh polygons: 167
- Input triangles: 86568

## Findings (15)

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-3.075`
- Limit: `0.25`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick","Abandoned_Warehouse_brick_light","Abandoned_Warehouse_brick_dark","Abandoned_Warehouse_mortar","Abandoned_Warehouse_stone"]}`
- Finding:
> The scene bottom is 3.075 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+3.075 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 0

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `3 node(s); 42.64 / 131.72 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[0,2.12,0]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_stone","Abandoned_Warehouse_wood","Abandoned_Warehouse_black"],"materialNames":["stone","wood","black"]}`
- Finding:
> Found 3 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Abandoned\_Warehouse\_stone: 91.43% exposed \(23.31 / 25.49 m²\), node center \[0, 2.12, 0\], sample points \[-9.5, -2.79, -6.33\], \[-9.5, -2.65, -6.67\], \[-9.17, -2.79, -7\], \[-9.17, -2.65, -6\], \[-8.83, -2.79, -6\]; Abandoned\_Warehouse\_wood: 12.04% exposed \(11.9 / 98.8 m²\), node center \[0.02, 2.75, 0.17\], sample points \[5.82, -1.82, 3.46\], \[6.18, -2.18, 3.46\], \[-6.28, -1.82, -2.54\], \[6.61, 8.18, -5.73\], \[6.59, 8.12, -5.67\]; Abandoned\_Warehouse\_black: 100% exposed \(7.43 / 7.43 m²\), node center \[0, 4.55, -0.15\], sample points \[-8.84, 5.27, -3.08\], \[-8.84, 5.43, -3.28\], \[-8.82, 5.27, -3.28\], \[-8.82, 5.43, -3.08\], \[-8.84, 3.67, 2.98\].
- Original finding index: 1

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.26`
- Limit: `0`
- Position (meters): `[-0.35,1.74,-4.01]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 2

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.29`
- Limit: `0`
- Position (meters): `[7.04,1.73,3.84]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_wood","Abandoned_Warehouse_brick_light"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 3

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[0.9599999999999994,-2.675000047683716,0.29999999999999966]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick","Abandoned_Warehouse_brick_light","Abandoned_Warehouse_brick_dark"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 4

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 5

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `71 edge(s); 117.96 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-4.31,1.68,-3.29]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick"]}`
- Finding:
> Found 71 unguarded edge segment\(s\) on an elevated walkable surface, 117.96 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `54 edge(s); 100.44 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-5.3,1.69,2.92]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick"]}`
- Finding:
> Found 54 unguarded edge segment\(s\) on an elevated walkable surface, 100.44 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `61 edge(s); 97.92 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[4.7,1.7,-3.45]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick"]}`
- Finding:
> Found 61 unguarded edge segment\(s\) on an elevated walkable surface, 97.92 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `51 edge(s); 96.72 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[4.16,1.67,3.03]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick_light"]}`
- Finding:
> Found 51 unguarded edge segment\(s\) on an elevated walkable surface, 96.72 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `13 edge(s); 28.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[6.1,1.7,4.77]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_wood"]}`
- Finding:
> Found 13 unguarded edge segment\(s\) on an elevated walkable surface, 28.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `15`
- Limit: `1 connected walkable component`
- Position (meters): `[5.899208731241472,1.76722369037904,3.635331514324693]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick","Abandoned_Warehouse_brick_light","Abandoned_Warehouse_brick_dark"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[5.9, 1.77, 3.64\] \(5.28 m²\) and \[7.85, 1.81, 3.67\] \(1.05 m²\), approximately 1.95 m apart
- Original finding index: 12

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `4.46`
- Limit: `0.35`
- Position (meters): `[-0.35,-2.62,-4.01]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick","Abandoned_Warehouse_brick_light","Abandoned_Warehouse_brick_dark"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 13

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `4.45`
- Limit: `0.35`
- Position (meters): `[7.04,-2.62,3.84]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick","Abandoned_Warehouse_brick_light","Abandoned_Warehouse_brick_dark"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 14
