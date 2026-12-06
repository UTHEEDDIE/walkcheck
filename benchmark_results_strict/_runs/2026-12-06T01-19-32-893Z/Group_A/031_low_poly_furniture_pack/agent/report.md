# Walkcheck repair report

- Verdict: REJECT
- Source: `low_poly_furniture_pack.glb`
- Source SHA-256: `681cffc7072fb44e16cfea7642039fe7c4e5a12acc271a6bb7fd8398ca83eb8f`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 29810
- Draw calls: 109
- Estimated VRAM (MiB): 2.07
- Walkable area (%): 50
- Floor openings: 0
- Navigation mesh polygons: 4
- Largest texture (px): 0
- Scene bounds size (m): `[14.82,4.5,10.35]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 50
- Navigation mesh polygons: 4
- Input triangles: 24096

## Findings (13)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `109`
- Limit: `80`
- Targets: `{"nodeNames":["axe_long_Material_0","axe_medium_Material_0","axe_short_Material_0","barrel_cat_closed_Material_0","barrel_cat_Material_0"],"materialNames":["Material"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: axe\_long\_Material\_0 \(1 primitives\), axe\_medium\_Material\_0 \(1 primitives\), axe\_short\_Material\_0 \(1 primitives\), barrel\_cat\_closed\_Material\_0 \(1 primitives\), barrel\_cat\_Material\_0 \(1 primitives\). Top materials by primitive count: Material \(109\). Merge enough groups to save at least 29 draw calls.
- Original finding index: 0

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-2.5`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 2.5 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+2.5 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 1

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[6.500000186264513,0.4999999857358022,-4.204999524046764]`
- Targets: `{"nodeNames":["bed_flo_double","bed_flo_double_Material_0","table_flo"]}`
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

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1.56`
- Limit: `12`
- Position (meters): `[6.500000186264513,0.4999999857358022,-4.204999524046764]`
- Finding:
> The total agent-valid navmesh area is only 1.56 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 5

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `245.0782`
- Limit: `10`
- Targets: `{"nodeNames":["bed_flo_bunker_Material_0","bed_flo_loft_Material_0","chair_modular_corner_Material_0"],"materialNames":["Material"]}`
- Finding:
> Double-sided surfaces total 245.0782 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 6

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `35`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 9.96 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[5.87,0.61,-4.19]`
- Targets: `{"nodeNames":["chair_yellow_Material_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 9.96 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 7.44 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[1.14,0.61,-4.15]`
- Targets: `{"nodeNames":["chair_modular_corner_Material_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 7.44 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `5 edge(s); 5.88 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-4.3,1.44,-4.08]`
- Targets: `{"nodeNames":["barrel_cat_Material_0"]}`
- Finding:
> Found 5 unguarded edge segment\(s\) on an elevated walkable surface, 5.88 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `5 edge(s); 5.76 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-1.3,1.13,-4.22]`
- Targets: `{"nodeNames":["barrel_yellow_Material_0"]}`
- Finding:
> Found 5 unguarded edge segment\(s\) on an elevated walkable surface, 5.76 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 3.84 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-6.14,1.42,-4.28]`
- Targets: `{"nodeNames":["axe_medium_Material_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 3.84 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12
