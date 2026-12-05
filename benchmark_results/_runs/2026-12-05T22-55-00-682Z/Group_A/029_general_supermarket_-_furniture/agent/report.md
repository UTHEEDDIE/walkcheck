# Walkcheck repair report

- Verdict: REJECT
- Source: `general_supermarket_-_furniture.glb`
- Source SHA-256: `3dc65eb163f8e234ea04aaf84cacf9ba0b246588be756c96f3943b702feac09b`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 19377
- Draw calls: 98
- Estimated VRAM (MiB): 17.37
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 2048
- Scene bounds size (m): `[39.57,4.02,15.97]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (4)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `98`
- Limit: `16`
- Targets: `{"nodeNames":["0","1","general_store_furniture_big_shelve_general_store_furniture_0","general_store_furniture_big_shelve.001_general_store_furniture_0","general_store_furniture_big_shelve.002_general_store_furniture_0"],"materialNames":["general_store_furniture"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: 0 \(1 primitives\), 1 \(1 primitives\), general\_store\_furniture\_big\_shelve\_general\_store\_furniture\_0 \(1 primitives\), general\_store\_furniture\_big\_shelve.001\_general\_store\_furniture\_0 \(1 primitives\), general\_store\_furniture\_big\_shelve.002\_general\_store\_furniture\_0 \(1 primitives\). Top materials by primitive count: general\_store\_furniture \(98\). Merge enough groups to save at least 82 draw calls.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `39.5666`
- Limit: `20`
- Targets: `{"nodeNames":["general_store_furniture_show_display.002_general_store_furniture_0","general_store_furniture_fence_grid.002_general_store_furniture_0","general_store_furniture_fence_grid.003_general_store_furniture_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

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
- Original finding index: 2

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
- Original finding index: 3
