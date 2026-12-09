# Walkcheck repair report

- Verdict: REJECT
- Source: `humber_armoured_car1941-1960s.glb`
- Source SHA-256: `00fe424f7976cdabbac9bf2dd8fcb10a4f27bebbd1deaecbb844698ac2114b2f`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 3543337
- Draw calls: 41
- Estimated VRAM (MiB): 101.81
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 0
- Scene bounds size (m): `[1.9,1.05,0.94]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (4)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `3543337`
- Limit: `50000`
- Targets: `{"nodeNames":["Object_35","Object_36","Object_6","Object_29","Object_30"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_35 \(103,388 tris\), Object\_36 \(99,802 tris\), Object\_6 \(98,119 tris\), Object\_29 \(94,699 tris\), Object\_30 \(94,323 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `41`
- Limit: `16`
- Targets: `{"nodeNames":["Object_10","Object_11","Object_12","Object_13","Object_14"],"materialNames":["material_0"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_10 \(1 primitives\), Object\_11 \(1 primitives\), Object\_12 \(1 primitives\), Object\_13 \(1 primitives\), Object\_14 \(1 primitives\). Top materials by primitive count: material\_0 \(41\). Merge enough groups to save at least 25 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `101.8111`
- Limit: `32`
- Targets: `{"nodeNames":["Object_35","Object_36","Object_6","Object_29","Object_30"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
- Original finding index: 2

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.5208`
- Limit: `0.05`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.5208 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.5208 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 3
