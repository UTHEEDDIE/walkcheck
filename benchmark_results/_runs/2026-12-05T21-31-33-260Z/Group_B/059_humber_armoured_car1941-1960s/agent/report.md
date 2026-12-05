# Walkcheck repair report

- Verdict: REJECT
- Source: `humber_armoured_car1941-1960s.glb`
- Source SHA-256: `00fe424f7976cdabbac9bf2dd8fcb10a4f27bebbd1deaecbb844698ac2114b2f`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 3543337
- Draw calls: 41
- Estimated VRAM (MiB): 101.81
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 0
- Scene bounds size (m): `[1.9,1.05,0.94]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 0
- Navigation mesh polygons: 0
- Input triangles: 3543337

## Findings (5)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `3543337`
- Limit: `150000`
- Targets: `{"nodeNames":["Object_35","Object_36","Object_6","Object_29","Object_30"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_35 \(103,388 tris\), Object\_36 \(99,802 tris\), Object\_6 \(98,119 tris\), Object\_29 \(94,699 tris\), Object\_30 \(94,323 tris\).
- Original finding index: 0

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `101.8111`
- Limit: `48`
- Targets: `{"nodeNames":["Object_35","Object_36","Object_6","Object_29","Object_30"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
- Original finding index: 1

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `1.8957`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 2

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.5208`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.5208 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.5208 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 3

### [WARN] `L4_GEOMETRY_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3543337`
- Limit: `2000000`
- Finding:
> Navigation analysis was skipped because structural geometry exceeds its safe limit.
- Suggested fix:
> Reduce geometry before running walkability analysis.
- Original finding index: 4
