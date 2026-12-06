# Walkcheck repair report

- Verdict: REJECT
- Source: `neon_alley_full_3d_v3.glb`
- Source SHA-256: `4a3fe1ce5fd5eb9d7f5088694dd8140c5c59dc5980ba99dfd16cc34baad52f42`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 63960
- Draw calls: 15
- Estimated VRAM (MiB): 1.21
- Walkable area (%): 95.39
- Floor openings: 0
- Navigation mesh polygons: 28
- Largest texture (px): 0
- Scene bounds size (m): `[15.25,25,10.49]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 95.39
- Navigation mesh polygons: 28
- Input triangles: 63960

## Findings (10)

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-9.5`
- Limit: `0.25`
- Targets: `{"nodeNames":["world"]}`
- Finding:
> The scene bottom is 9.5 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+9.5 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 0

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `6 node(s); 176.84 / 557.71 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[0,3.38,4.6]`
- Targets: `{"nodeNames":["Geometry_glass","Geometry_stone","Geometry_mortar","Geometry_lit","Geometry_wood","Geometry_rubber"],"materialNames":["Night glass","Worn stone","Mortar","Warm lit glass","Weathered wood","Rubber"]}`
- Finding:
> Found 6 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Geometry\_glass: 100% exposed \(71.89 / 71.89 m²\), node center \[0, 3.38, 4.6\], sample points \[-5.64, -1.67, 7.01\], \[-5.64, -1.33, 6.49\], \[-5.59, -1.67, 6.49\], \[-5.59, -1.33, 7.01\], \[-5.64, 2.33, 7.01\]; Geometry\_stone: 14.28% exposed \(41.19 / 288.42 m²\), node center \[0, 2.08, 4.88\], sample points \[-5.05, -1.67, -0.09\], \[6.07, -8.58, 0.18\], \[7.63, -8.23, 0.18\], \[5.04, 0.48, 3.08\], \[-6.04, 0.48, 3.1\]; Geometry\_mortar: 19.17% exposed \(29.88 / 155.88 m²\), node center \[0, 3.42, 4.6\], sample points \[-5, 12.52, 6.16\], \[-5, 12.58, 5.64\], \[-4, 12.52, 5.64\], \[-4, 12.58, 6.16\], \[-2.6, 12.52, 6.16\]; Geometry\_lit: 98.26% exposed \(28.72 / 29.23 m²\), node center \[0, 3.38, 4.6\], sample points \[-5.64, -5.03, 6.49\], \[-5.59, -5.37, 6.49\], \[-5.59, -5.03, 7.01\], \[-5.64, 9.83, 7.01\], \[-5.64, 10.17, 6.49\]; Geometry\_wood: 36.79% exposed \(3.77 / 10.23 m²\), node center \[0, 3.27, 1.19\], sample points \[-3.64, -5.47, 1.06\], \[-3.64, -5.23, 0.88\], \[-2.86, -5.47, 0.88\], \[-2.86, -5.23, 1.06\], \[2.86, -5.47, 1.06\].
- Original finding index: 1

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[0.4349999999999998,13.6,4.164999992847442]`
- Targets: `{"nodeNames":["world","Geometry_brick","Geometry_brick2"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 2

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 3

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 29.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0,13.5,5.95]`
- Targets: `{"nodeNames":["Geometry_rust"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 29.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `11 edge(s); 21.6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-5.35,-2.74,3.51]`
- Targets: `{"nodeNames":["Geometry_brick"]}`
- Finding:
> Found 11 unguarded edge segment\(s\) on an elevated walkable surface, 21.6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `11 edge(s); 21 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[5.39,-2.74,3.51]`
- Targets: `{"nodeNames":["Geometry_brick"]}`
- Finding:
> Found 11 unguarded edge segment\(s\) on an elevated walkable surface, 21 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `4 edge(s); 5.28 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.7,9.11,9.01]`
- Targets: `{"nodeNames":["Geometry_brick2"]}`
- Finding:
> Found 4 unguarded edge segment\(s\) on an elevated walkable surface, 5.28 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `6`
- Limit: `1 connected walkable component`
- Position (meters): `[4.195,-3.5,0.8849999928474426]`
- Targets: `{"nodeNames":["world","Geometry_brick","Geometry_brick2"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[4.2, -3.5, 0.88\] \(0.95 m²\) and \[6.89, -7.88, 1.66\] \(0.6 m²\), approximately 5.2 m apart
- Original finding index: 9
