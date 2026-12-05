# Walkcheck repair report

- Verdict: WARN
- Source: `05_triangle_budget.glb`
- Source SHA-256: `295ddbfaba2849166f83edfc341c1381bb04b48dcae115003bfe8362a9da2492`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 86
- Draw calls: 1
- Estimated VRAM (MiB): 0
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 10
- Largest texture (px): 0
- Scene bounds size (m): `[8,2.5,4]`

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
- Input triangles: 86

## Findings (1)

### [WARN] `L1_ORPHAN_RESOURCE`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `0`
- Targets: `{"nodeNames":["heavy-mesh"],"materialNames":[],"textureNames":[]}`
- Finding:
> Found 1 unused mesh\(es\), 0 unused material\(s\) and 0 unused texture\(s\) outside the active scene graph.
- Suggested fix:
> Run a prune pass before shipping; orphan resources inflate download size and GPU upload.
- Original finding index: 0
