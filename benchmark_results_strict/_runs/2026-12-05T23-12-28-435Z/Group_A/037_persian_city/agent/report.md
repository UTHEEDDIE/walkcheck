# Walkcheck repair report

- Verdict: REJECT
- Source: `persian_city.glb`
- Source SHA-256: `3cca4d2bb52f67c03fc72c1db1ccffd7c5636515daac6253faa6778935c2c433`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 736772
- Draw calls: 160
- Estimated VRAM (MiB): 47.61
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 2048
- Scene bounds size (m): `[6797.37,996.47,6602.5]`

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
- Input triangles: 736772

## Findings (10)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `736772`
- Limit: `150000`
- Targets: `{"nodeNames":["Object_144","Object_119","Object_104","Object_103","Object_108"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_144 \(6,658 tris\), Object\_119 \(6,133 tris\), Object\_104 \(6,068 tris\), Object\_103 \(6,051 tris\), Object\_108 \(5,944 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `160`
- Limit: `80`
- Targets: `{"nodeNames":["Object_10","Object_100","Object_101","Object_102","Object_103"],"materialNames":["PlanksNew0037_17_S_1","PlanksOld0002_5_S_1","LoamWalls0045_4_S_1","LoamWalls0012_2_S_1_1","LoamWalls0014_S_1","Fencing_Lattice_Natural","LoamWalls0029_S_1","BrickOldSharp0184_1_S_1","dubai_desert_aerial_view_3230306"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_10 \(1 primitives\), Object\_100 \(1 primitives\), Object\_101 \(1 primitives\), Object\_102 \(1 primitives\), Object\_103 \(1 primitives\). Top materials by primitive count: PlanksNew0037\_17\_S\_1 \(41\), PlanksOld0002\_5\_S\_1 \(38\), LoamWalls0045\_4\_S\_1 \(35\), LoamWalls0012\_2\_S\_1\_1 \(24\), LoamWalls0014\_S\_1 \(9\). Merge enough groups to save at least 80 draw calls.
- Original finding index: 1

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `6797.3701`
- Limit: `50`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_42"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `996.474`
- Limit: `30`
- Targets: `{"nodeNames":["Object_87","Object_43","Object_41"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `6602.5`
- Limit: `50`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_121"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 4

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-111`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 111 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+111 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 5

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3116664545`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 6

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3116664545`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 7

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `227886169.9065`
- Limit: `10`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_5","Object_6","Object_7","Object_8","Object_9","Object_10","Object_11","Object_12"],"materialNames":["dubai_desert_aerial_view_3230306","BrickOldSharp0184_1_S_1","Fencing_Lattice_Natural","LoamWalls0012_2_S_1_1","LoamWalls0014_S_1","LoamWalls0029_S_1","LoamWalls0045_4_S_1","PlanksNew0037_17_S_1","PlanksOld0002_5_S_1"]}`
- Finding:
> Double-sided surfaces total 227886169.9065 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 8

### [WARN] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `6797.3701`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 9
