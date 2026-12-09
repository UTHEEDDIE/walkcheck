# Walkcheck repair report

- Verdict: REJECT
- Source: `low_poly_furniture_pack.glb`
- Source SHA-256: `681cffc7072fb44e16cfea7642039fe7c4e5a12acc271a6bb7fd8398ca83eb8f`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 29810
- Draw calls: 109
- Estimated VRAM (MiB): 2.07
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 0
- Scene bounds size (m): `[14.82,4.5,10.35]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (3)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `109`
- Limit: `16`
- Targets: `{"nodeNames":["axe_long_Material_0","axe_medium_Material_0","axe_short_Material_0","barrel_cat_closed_Material_0","barrel_cat_Material_0"],"materialNames":["Material"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: axe\_long\_Material\_0 \(1 primitives\), axe\_medium\_Material\_0 \(1 primitives\), axe\_short\_Material\_0 \(1 primitives\), barrel\_cat\_closed\_Material\_0 \(1 primitives\), barrel\_cat\_Material\_0 \(1 primitives\). Top materials by primitive count: Material \(109\). Merge enough groups to save at least 93 draw calls.
- Original finding index: 0

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-2.5`
- Limit: `0.05`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 2.5 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+2.5 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 1

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `245.0782`
- Limit: `2`
- Targets: `{"nodeNames":["bed_flo_bunker_Material_0","bed_flo_loft_Material_0","chair_modular_corner_Material_0","chair_lucy_sofa_long_Material_0","bed_flo_double_Material_0","chair_modular_side_Material_0","bed_flo_single_alt_Material_0","shelf_cat_tall_Material_0","chair_jesse_sofa_Material_0","chair_lucy_sofa_Material_0"],"materialNames":["Material"]}`
- Finding:
> Double-sided surfaces total 245.0782 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 2
