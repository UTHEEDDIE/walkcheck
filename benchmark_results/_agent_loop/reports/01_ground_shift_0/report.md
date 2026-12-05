# Walkcheck repair report

- Verdict: REJECT
- Source: `01_ground_shift.glb`
- Source SHA-256: `c0fec17ca738fd384a27bc87d2415be6c12297607595a3f84ff5d21c4159098b`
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

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `2`
- Limit: `0.25`
- Targets: `{"nodeNames":["STRUCTURE_demo","SPAWN_entry","ZONE_back"]}`
- Finding:
> The scene bottom is 2 m above Y = 0.
- Suggested fix:
> Suggested root offset: translate root by -2 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 0
