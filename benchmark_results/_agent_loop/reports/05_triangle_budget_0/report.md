# Walkcheck repair report

- Verdict: REJECT
- Source: `05_triangle_budget.glb`
- Source SHA-256: `ad6fbe314de839e539f09b8c79548c2630a3bda0329ef55eaf55264464f73d9f`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 200086
- Draw calls: 2
- Estimated VRAM (MiB): 9.16
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 10
- Largest texture (px): 0
- Scene bounds size (m): `[25,2.5,24]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 100
- Navigation mesh polygons: 10
- Input triangles: 200086

## Findings (2)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `200086`
- Limit: `150000`
- Targets: `{"nodeNames":["HEAVY_EXTRA","STRUCTURE_demo"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: HEAVY\_EXTRA \(200,000 tris\), STRUCTURE\_demo \(86 tris\).
- Original finding index: 0

### [WARN] `L2_BOUNDS_OUTLIER`

- Layer: `L2`
- Agent: `—`
- Measured: `1`
- Limit: `0 nodes outside the compact geometry bounds`
- Position (meters): `[4,1.25,2]`
- Finding:
> A small amount of geometry expands the scene bounds away from the compact asset.
- Suggested fix:
> Review the listed nodes; distant cameras, background meshes, and accidental exports often cause this pattern.
>
> Nodes and coordinates: STRUCTURE\_demo at \[4, 1.25, 2\] \(86 triangles\)
- Original finding index: 1
