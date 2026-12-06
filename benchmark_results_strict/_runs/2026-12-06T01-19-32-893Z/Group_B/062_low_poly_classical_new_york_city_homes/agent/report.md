# Walkcheck repair report

- Verdict: REJECT
- Source: `low_poly_classical_new_york_city_homes.glb`
- Source SHA-256: `c60035768a399e43eaf8387b04af9cfee904cc96ff920605d0227d1ff88e0f90`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 8146
- Draw calls: 6
- Estimated VRAM (MiB): 34.43
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 2048
- Scene bounds size (m): `[187.77,103.79,112.58]`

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
- Input triangles: 8146

## Findings (7)

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `187.769`
- Limit: `50`
- Targets: `{"nodeNames":["jg.004_Building1_0","jg.002_Construction_0","jg.003_Walls_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `103.7931`
- Limit: `30`
- Targets: `{"nodeNames":["jg.004_Building1_0","jg.001_Building3_0","jg.003_Walls_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `112.5815`
- Limit: `50`
- Targets: `{"nodeNames":["jg.004_Building1_0","jg.003_Walls_0","jg.001_Building3_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1469535`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 3

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1469535`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 4

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `114720.766`
- Limit: `10`
- Targets: `{"nodeNames":["jg.005_Fence Trimsheet_0","jg.001_Building3_0","jg.002_Construction_0","jg.003_Walls_0","jg.004_Building1_0","jg.006_Building2_0"],"materialNames":["Fence_Trimsheet","Building3","Construction","Walls","Building1","Building2"]}`
- Finding:
> Double-sided surfaces total 114720.766 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 5

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `0.999`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.999 m above Y = 0.
- Suggested fix:
> Suggested root offset: translate root by -0.999 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 6
