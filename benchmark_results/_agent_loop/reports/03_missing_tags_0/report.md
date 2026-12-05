# Walkcheck repair report

- Verdict: REJECT
- Source: `03_missing_tags.glb`
- Source SHA-256: `cf5a654a05bffcf3e3181abcf601be13eba6e159b636140fa759eba9504fbb01`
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

## Findings (2)

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Position (meters): `[5.919999999999999,0.09999999999999999,2.22]`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 0

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Position (meters): `[5.919999999999999,0.09999999999999999,2.22]`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 1
