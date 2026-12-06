# Walkcheck repair report

- Verdict: REJECT
- Source: `underground_speakeasy_passage.glb`
- Source SHA-256: `3ee829bd0cc825acfa07813963a4b0bf5a8531d37f58894601ebc5fc2c6b29c4`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 46984
- Draw calls: 23
- Estimated VRAM (MiB): 0.88
- Walkable area (%): 98
- Floor openings: 0
- Navigation mesh polygons: 56
- Largest texture (px): 0
- Scene bounds size (m): `[8.74,5.25,20.2]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 98
- Navigation mesh polygons: 56
- Input triangles: 46984

## Findings (8)

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `3 node(s); 43.36 / 68.23 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[-0.91,1.52,3.78]`
- Targets: `{"nodeNames":["Underground_Speakeasy_Passage_wood","Underground_Speakeasy_Passage_wood_dark","Underground_Speakeasy_Passage_wood_light"],"materialNames":["wood","wood dark","wood light"]}`
- Finding:
> Found 3 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Underground\_Speakeasy\_Passage\_wood: 73.73% exposed \(31.79 / 43.12 m²\), node center \[-0.91, 1.52, 3.78\], sample points \[-1.27, 1.25, -0.66\], \[-1.27, 1.55, 0.26\], \[-0.93, 1.25, 0.26\], \[-0.93, 1.55, -0.66\], \[-2.17, 1.25, -1.46\]; Underground\_Speakeasy\_Passage\_wood\_dark: 42.12% exposed \(8.33 / 19.79 m²\), node center \[-0.27, 2.4, -0.04\], sample points \[2.47, 0.99, 1.45\], \[2.47, 0.51, 2.55\], \[2.92, 0.99, 2.18\], \[1.58, 0.99, 1.82\], \[1.58, 0.51, 2.18\]; Underground\_Speakeasy\_Passage\_wood\_light: 60.84% exposed \(3.24 / 5.32 m²\), node center \[-0.15, 1.87, 0.48\], sample points \[-3.45, 3.49, 8.97\], \[-3.45, 3.41, 9.03\], \[-1.25, 3.49, 9.03\], \[-1.25, 3.41, 8.97\], \[-2.45, 0.46, 4.75\].
- Original finding index: 0

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[2.287999847412109,0.09999998807907107,-8.060000381469726]`
- Targets: `{"nodeNames":["Underground_Speakeasy_Passage_brick","Underground_Speakeasy_Passage_brick_light","Underground_Speakeasy_Passage_brick_dark"]}`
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

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.3`
- Limit: `0.25`
- Targets: `{"nodeNames":["Underground_Speakeasy_Passage_brick","Underground_Speakeasy_Passage_brick_light","Underground_Speakeasy_Passage_brick_dark","Underground_Speakeasy_Passage_mortar","Underground_Speakeasy_Passage_stone"]}`
- Finding:
> The scene bottom is 0.3 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.3 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 1.44 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.87,1.03,-7.22]`
- Targets: `{"nodeNames":["Underground_Speakeasy_Passage_brick"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 1.44 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 1.32 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.53,1.03,-7.23]`
- Targets: `{"nodeNames":["Underground_Speakeasy_Passage_brick"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 1.32 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `1 connected walkable component`
- Position (meters): `[0.3289210595333212,0.1426595466275185,1.0146653873293758]`
- Targets: `{"nodeNames":["Underground_Speakeasy_Passage_brick","Underground_Speakeasy_Passage_brick_light","Underground_Speakeasy_Passage_brick_dark"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[0.33, 0.14, 1.01\] \(64.15 m²\) and \[-0.26, 1.1, -7.32\] \(0.79 m²\), approximately 8.41 m apart
- Original finding index: 7
