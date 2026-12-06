# Walkcheck repair report

- Verdict: REJECT
- Source: `asia_building.glb`
- Source SHA-256: `43805d60cb619b8144c8b3073e28747ef6ab2dd77ff9d5471b48dd7ded746694`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 14336
- Draw calls: 53
- Estimated VRAM (MiB): 7.37
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 1024
- Scene bounds size (m): `[168.83,175.07,159.63]`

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
- Input triangles: 14336

## Findings (6)

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `168.8288`
- Limit: `50`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0","polySurface3488_concrete_02.1_0","polySurface3488_concrete_fine.1_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `175.0736`
- Limit: `30`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0","apartment_02_fine_build_01_0","apartment_02_fine_concrete_02_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `159.6343`
- Limit: `50`
- Targets: `{"nodeNames":["polySurface3488_concrete_fine.1_0","apartment_02_fine_concrete_02_0","apartment_02_fine_concrete_fine_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1872717`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 3

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1872717`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 4

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `232018.8237`
- Limit: `10`
- Targets: `{"nodeNames":["apartment_02_fine_concrete_fine_0","apartment_02_fine_build_01_0","apartment_02_fine_concrete_02_0","apartment_02_fine_concrete_0","polySurface3488_concrete_02.1_0","polySurface3488_concrete_fine.1_0","polySurface3489_concrete_02.2_0","polySurface3489_rooftop_01_0","polySurface3490_concrete_02.3_0","polySurface3490_rooftop_01.1_0"],"materialNames":["concrete_fine","build_01","concrete_02","concrete","concrete_02.1","concrete_fine.1","concrete_02.2","rooftop_01","concrete_02.3","rooftop_01.1"]}`
- Finding:
> Double-sided surfaces total 232018.8237 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 5
