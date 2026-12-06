# Walkcheck repair report

- Verdict: REJECT
- Source: `automotive_workshop.glb`
- Source SHA-256: `638da93f73671cfc12e6907ed4d2b4559741e7565611e2be9ecf353c1ffd8d1b`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 62672
- Draw calls: 19
- Estimated VRAM (MiB): 1.19
- Walkable area (%): 99.74
- Floor openings: 0
- Navigation mesh polygons: 74
- Largest texture (px): 0
- Scene bounds size (m): `[18.17,7.64,12.25]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 99.74
- Navigation mesh polygons: 74
- Input triangles: 62672

## Findings (6)

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `6 node(s); 77.65 / 101.48 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[0,3.11,5.85]`
- Targets: `{"nodeNames":["Automotive_Workshop_stone","Automotive_Workshop_red","Automotive_Workshop_steel","Automotive_Workshop_rubber","Automotive_Workshop_green","Automotive_Workshop_yellow"],"materialNames":["stone","red","steel","rubber","green","yellow"]}`
- Finding:
> Found 6 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Automotive\_Workshop\_stone: 100% exposed \(25.04 / 25.04 m²\), node center \[0, 3.11, 5.85\], sample points \[-2.53, 5.62, 5.45\], \[-2.53, 5.74, 6.25\], \[2.53, 5.62, 6.25\], \[2.53, 5.74, 5.45\], \[-8.44, 0.43, 5.53\]; Automotive\_Workshop\_red: 100% exposed \(19.62 / 19.62 m²\), node center \[-1.78, 0.98, -0.58\], sample points \[-4.33, 0.7, -4.19\], \[-4.33, 1.3, -3.41\], \[-3.98, 0.7, -3.41\], \[-3.98, 1.3, -4.19\], \[3.38, 0.7, -4.19\]; Automotive\_Workshop\_steel: 80.94% exposed \(14.3 / 17.66 m²\), node center \[0, 3.54, -0.39\], sample points \[-2.67, 0.38, -4.6\], \[-2.67, 0.73, -4.84\], \[-2.03, 0.38, -4.84\], \[-2.03, 0.73, -4.6\], \[2.03, 0.38, -4.6\]; Automotive\_Workshop\_rubber: 100% exposed \(10.18 / 10.18 m²\), node center \[-8.1, 1.1, 1.75\], sample points \[-8.06, 0.36, 3.78\], \[-8.01, 0.48, 3.77\], \[-8.01, 0.36, 2.63\], \[-8.06, 0.48, 2.62\], \[-8.06, 1.26, 3.78\]; Automotive\_Workshop\_green: 32.25% exposed \(7.13 / 22.11 m²\), node center \[0.32, 1.73, -0.71\], sample points \[6.6, 0.66, 2.87\], \[6.6, 1.18, 2.43\], \[7.6, 0.66, 2.43\], \[7.6, 1.18, 2.87\], \[6.93, 0.66, 2\].
- Original finding index: 0

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[3.5999996185302727,0.060000005364418074,3.2999999999999994]`
- Targets: `{"nodeNames":["Automotive_Workshop_brick","Automotive_Workshop_brick_light","Automotive_Workshop_mortar"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 1

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 2

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 3

### [ERROR] `L4_BOTTLENECK`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.3`
- Limit: `0.9`
- Position (meters): `[6.328518137048791,0.060000005364418074,1.7099999999999997]`
- Targets: `{"nodeNames":["Automotive_Workshop_brick","Automotive_Workshop_brick_light","Automotive_Workshop_mortar"]}`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 3.84 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[7.1,1.7,2.64]`
- Targets: `{"nodeNames":["Automotive_Workshop_brick_light"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 3.84 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5
