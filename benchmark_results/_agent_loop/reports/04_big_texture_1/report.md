# Walkcheck repair report

- Verdict: WARN
- Source: `04_big_texture.glb`
- Source SHA-256: `a096ce380236ee4f45e29a1efad7195857e716ca269487263b19ac50bf6a1b67`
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
- Targets: `{"nodeNames":[],"materialNames":[],"textureNames":["AI_4k"]}`
- Finding:
> Found 0 unused mesh\(es\), 0 unused material\(s\) and 1 unused texture\(s\) outside the active scene graph.
- Suggested fix:
> Run a prune pass before shipping; orphan resources inflate download size and GPU upload.
- Original finding index: 0
