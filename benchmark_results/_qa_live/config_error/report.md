# Walkcheck repair report

- Verdict: REJECT
- Source: `09_room-small-mesh.glb`
- Source SHA-256: `33275e6385775d44bb991983a7c921ae747d3981c1bc48bf07a5b0d1146328ad`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Indie interior 25 x 25 x 12 m (`indie-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 98
- Draw calls: 2
- Estimated VRAM (MiB): 0
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 10
- Largest texture (px): 0
- Scene bounds size (m): `[8,2.5,4]`

## Profile limits

- Triangle budget: `200000`
- Draw-call budget: `120`
- VRAM budget (MiB): `64`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[25,12,25]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 100
- Navigation mesh polygons: 10
- Input triangles: 86

## Findings (1)

### [ERROR] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 0
