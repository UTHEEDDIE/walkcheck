# Walkcheck repair report

- Verdict: REJECT
- Source: `tavern_furniture.glb`
- Source SHA-256: `d4ea4591f13198ef1821bfe4a204993cebe37e03b3360132dca64d788a35ecd7`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 2700
- Draw calls: 225
- Estimated VRAM (MiB): 0.33
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 256
- Scene bounds size (m): `[9.24,3.2,5.02]`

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
- Measured: `225`
- Limit: `16`
- Targets: `{"nodeNames":["Object_101","Object_103","Object_106","Object_108","Object_11"],"materialNames":["material_5","material_1","material_0","material_10","material_9","material_12","material_4","material_2","material_3","material_6"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_101 \(1 primitives\), Object\_103 \(1 primitives\), Object\_106 \(1 primitives\), Object\_108 \(1 primitives\), Object\_11 \(1 primitives\). Top materials by primitive count: material\_5 \(44\), material\_1 \(34\), material\_0 \(30\), material\_10 \(30\), material\_9 \(23\). Merge enough groups to save at least 209 draw calls.
- Original finding index: 0

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `182.3307`
- Limit: `2`
- Targets: `{"nodeNames":["Object_226","Object_228","Object_222","Object_224","Object_230","Object_202","Object_204","Object_206","Object_210","Object_208"],"materialNames":["material_5","material_0","material_4","material_2","material_1","material_7","material_8","material_11","material_12","material_10"]}`
- Finding:
> Double-sided surfaces total 182.3307 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 1

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.2`
- Limit: `0.05`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.2 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.2 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 2
