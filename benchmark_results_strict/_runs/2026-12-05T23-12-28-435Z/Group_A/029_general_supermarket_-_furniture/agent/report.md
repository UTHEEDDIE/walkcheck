# Walkcheck repair report

- Verdict: REJECT
- Source: `general_supermarket_-_furniture.glb`
- Source SHA-256: `3dc65eb163f8e234ea04aaf84cacf9ba0b246588be756c96f3943b702feac09b`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 19377
- Draw calls: 98
- Estimated VRAM (MiB): 17.37
- Walkable area (%): 40.33
- Floor openings: 0
- Navigation mesh polygons: 43
- Largest texture (px): 2048
- Scene bounds size (m): `[39.57,4.02,15.97]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 40.33
- Navigation mesh polygons: 43
- Input triangles: 19369

## Findings (13)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `98`
- Limit: `80`
- Targets: `{"nodeNames":["0","1","general_store_furniture_big_shelve_general_store_furniture_0","general_store_furniture_big_shelve.001_general_store_furniture_0","general_store_furniture_big_shelve.002_general_store_furniture_0"],"materialNames":["general_store_furniture"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: 0 \(1 primitives\), 1 \(1 primitives\), general\_store\_furniture\_big\_shelve\_general\_store\_furniture\_0 \(1 primitives\), general\_store\_furniture\_big\_shelve.001\_general\_store\_furniture\_0 \(1 primitives\), general\_store\_furniture\_big\_shelve.002\_general\_store\_furniture\_0 \(1 primitives\). Top materials by primitive count: general\_store\_furniture \(98\). Merge enough groups to save at least 18 draw calls.
- Original finding index: 0

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-10.21891058387806,0.57987210648547,0.3226078231260705]`
- Targets: `{"nodeNames":["general_store_furniture_show_display.002","general_store_furniture_show_display.002_general_store_furniture_0","general_store_furniture_big_shelve"]}`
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

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `6`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["general_store_furniture_big_shelve.001_general_store_furniture_0","general_store_furniture_big_shelve.002_general_store_furniture_0","general_store_furniture_cart_general_store_furniture_0","general_store_furniture_caddy_general_store_furniture_0","general_store_market_container.006_general_store_furniture_0","general_store_market_container.010_general_store_furniture_0"],"materialNames":["general_store_furniture"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 4

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `732.2666`
- Limit: `10`
- Targets: `{"nodeNames":["general_store_furniture_freezer.001_general_store_furniture_0","general_store_furniture_display.001_general_store_furniture_0","0","general_store_furniture_big_shelve.001_general_store_furniture_0","general_store_furniture_freezer_empty_general_store_furniture_0","general_store_furniture_display.002_general_store_furniture_0","general_store_furniture_big_shelve.002_general_store_furniture_0","general_store_furniture_fence_grid.002_general_store_furniture_0","general_store_furniture_fence_grid.003_general_store_furniture_0","general_store_furniture_freezer.002_general_store_furniture_0"],"materialNames":["general_store_furniture"]}`
- Finding:
> Double-sided surfaces total 732.2666 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 5

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `5 edge(s); 24.36 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[12.28,1.04,2.03]`
- Targets: `{"nodeNames":["general_store_market_container.010_general_store_furniture_0"]}`
- Finding:
> Found 5 unguarded edge segment\(s\) on an elevated walkable surface, 24.36 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 12.48 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-8.36,0.91,-4.06]`
- Targets: `{"nodeNames":["general_store_furniture_big_shelve.002_general_store_furniture_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 12.48 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 12.48 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[3.01,1.08,2.33]`
- Targets: `{"nodeNames":["general_store_furniture_caddy_general_store_furniture_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 12.48 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 11.52 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-14.64,2.38,-3.16]`
- Targets: `{"nodeNames":["general_store_furniture_big_shelve.001_general_store_furniture_0"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 11.52 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 8.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[3.04,1.12,-0.31]`
- Targets: `{"nodeNames":["general_store_furniture_cart_general_store_furniture_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 8.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `10`
- Limit: `1 connected walkable component`
- Position (meters): `[3.04108941612194,0.07987210648547,4.82260782312607]`
- Targets: `{"nodeNames":["general_store_furniture_flat_grid.001","general_store_furniture_flat_grid.001_general_store_furniture_0","general_store_furniture_top_glass_piece"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[3.04, 0.08, 4.82\] \(0.52 m²\) and \[3.04, 0.08, 6.32\] \(0.69 m²\), approximately 1.5 m apart
- Original finding index: 12
