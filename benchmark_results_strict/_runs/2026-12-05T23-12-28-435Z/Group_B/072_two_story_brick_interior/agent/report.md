# Walkcheck repair report

- Verdict: REJECT
- Source: `two_story_brick_interior.glb`
- Source SHA-256: `befd5fef0627ea5fe765fd6ae1e3bab3dab61829117a5bf802db23acf7b4788b`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 50912
- Draw calls: 14
- Estimated VRAM (MiB): 0.97
- Walkable area (%): 66.65
- Floor openings: 0
- Navigation mesh polygons: 52
- Largest texture (px): 0
- Scene bounds size (m): `[14.72,6.82,12.41]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 66.65
- Navigation mesh polygons: 52
- Input triangles: 50900

## Findings (9)

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `4 node(s); 133.12 / 203.29 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[-0.2,1.62,0]`
- Targets: `{"nodeNames":["Two_Story_Brick_Interior_tile","Two_Story_Brick_Interior_concrete","Two_Story_Brick_Interior_stone","Two_Story_Brick_Interior_wood_light"],"materialNames":["tile","concrete","stone","wood light"]}`
- Finding:
> Found 4 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Two\_Story\_Brick\_Interior\_tile: 96% exposed \(84.1 / 87.61 m²\), node center \[-0.2, 1.62, 0\], sample points \[-5.05, 0.01, -0.62\], \[-6.28, 0.03, -0.58\], \[4.94, 0.01, -5.5\], \[4.94, 0.03, -4.72\], \[5.2, 0.01, -4.72\]; Two\_Story\_Brick\_Interior\_concrete: 100% exposed \(29.41 / 29.41 m²\), node center \[0, 1.44, 0\], sample points \[-2.27, 2.96, -5.45\], \[-2.27, 3.08, 0.55\], \[2.27, 2.96, 0.55\], \[2.27, 3.08, -5.45\], \[-2.42, -0.21, -6.15\]; Two\_Story\_Brick\_Interior\_stone: 25.24% exposed \(17.41 / 68.99 m²\), node center \[0, 3.22, 0\], sample points \[5.2, 2.67, -5.5\], \[-7.26, 3.89, -5.6\], \[-7.26, 3.97, -5.8\], \[-7.05, 3.89, -6.01\], \[-7.05, 3.97, -5.39\]; Two\_Story\_Brick\_Interior\_wood\_light: 12.74% exposed \(2.2 / 17.29 m²\), node center \[1.89, 2.25, 1.87\], sample points \[-2.55, 0.25, 4.31\], \[-2.55, 0.3, 4.17\], \[-1.23, 0.25, 4.17\], \[-1.23, 0.3, 4.31\], \[-0.33, 2.15, 1.16\].
- Original finding index: 0

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[2.6999998664855944,0.08999999761581423,-1.6600002288818363]`
- Targets: `{"nodeNames":["Two_Story_Brick_Interior_brick","Two_Story_Brick_Interior_brick_light","Two_Story_Brick_Interior_mortar"]}`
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
- Measured: `-0.31`
- Limit: `0.25`
- Targets: `{"nodeNames":["Two_Story_Brick_Interior_brick","Two_Story_Brick_Interior_brick_light","Two_Story_Brick_Interior_mortar","Two_Story_Brick_Interior_stone","Two_Story_Brick_Interior_concrete"]}`
- Finding:
> The scene bottom is 0.31 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.31 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 4

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 2.28 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.67,1.88,1.83]`
- Targets: `{"nodeNames":["Two_Story_Brick_Interior_brick_light"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 2.28 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 1.68 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.53,0.9,3.46]`
- Targets: `{"nodeNames":["Two_Story_Brick_Interior_brick_light"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 1.68 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `1 connected walkable component`
- Position (meters): `[0.08193994529876217,0.0971536446564571,0.007885376125117787]`
- Targets: `{"nodeNames":["Two_Story_Brick_Interior_brick","Two_Story_Brick_Interior_brick_light","Two_Story_Brick_Interior_mortar"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[0.08, 0.1, 0.01\] \(124.24 m²\) and \[-0.12, 3.29, -2.56\] \(62.17 m²\), approximately 4.1 m apart
- Original finding index: 8
