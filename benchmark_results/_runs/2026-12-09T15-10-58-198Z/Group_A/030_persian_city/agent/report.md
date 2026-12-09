# Walkcheck repair report

- Verdict: REJECT
- Source: `persian_city.glb`
- Source SHA-256: `3cca4d2bb52f67c03fc72c1db1ccffd7c5636515daac6253faa6778935c2c433`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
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

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 0
- Navigation mesh polygons: 0
- Input triangles: 736772

## Findings (9)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `736772`
- Limit: `350000`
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
- Limit: `150`
- Targets: `{"nodeNames":["Object_10","Object_100","Object_101","Object_102","Object_103"],"materialNames":["PlanksNew0037_17_S_1","PlanksOld0002_5_S_1","LoamWalls0045_4_S_1","LoamWalls0012_2_S_1_1","LoamWalls0014_S_1","Fencing_Lattice_Natural","LoamWalls0029_S_1","BrickOldSharp0184_1_S_1","dubai_desert_aerial_view_3230306"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_10 \(1 primitives\), Object\_100 \(1 primitives\), Object\_101 \(1 primitives\), Object\_102 \(1 primitives\), Object\_103 \(1 primitives\). Top materials by primitive count: PlanksNew0037\_17\_S\_1 \(41\), PlanksOld0002\_5\_S\_1 \(38\), LoamWalls0045\_4\_S\_1 \(35\), LoamWalls0012\_2\_S\_1\_1 \(24\), LoamWalls0014\_S\_1 \(9\). Merge enough groups to save at least 10 draw calls.
- Original finding index: 1

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `6797.3701`
- Limit: `120`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_42","Object_127","Object_5"],"nodeBounds":[{"name":"Object_3","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_3","min":[-2655.87,-111,-3572.25],"max":[4141.5,-6,3030.25],"position":[742.81,-58.5,-271],"size":[6797.37,105,6602.5]},{"name":"Object_4","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_4","min":[-1978.68,-6,-3212.16],"max":[3623.48,713.42,2373.94],"position":[822.4,353.71,-419.11],"size":[5602.16,719.42,5586.1]},{"name":"Object_42","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_42","min":[-1978.68,-6,-3212.16],"max":[3623.48,776.72,1829.64],"position":[822.4,385.36,-691.26],"size":[5602.16,782.72,5041.8]},{"name":"Object_127","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_127","min":[-1969,13.29,-3134.55],"max":[3624.89,838.13,1548.5],"position":[827.94,425.71,-793.02],"size":[5593.89,824.83,4683.05]},{"name":"Object_5","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_5","min":[-1928.45,-6,-3114.53],"max":[3582.41,299.75,1591.09],"position":[826.98,146.88,-761.72],"size":[5510.86,305.75,4705.62]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: Object\_3 \(6797.37 m, bbox \[-2655.87, -111, -3572.25\]–\[4141.5, -6, 3030.25\]\), Object\_4 \(5602.16 m, bbox \[-1978.68, -6, -3212.16\]–\[3623.48, 713.42, 2373.94\]\), Object\_42 \(5602.16 m, bbox \[-1978.68, -6, -3212.16\]–\[3623.48, 776.72, 1829.64\]\), Object\_127 \(5593.89 m, bbox \[-1969, 13.29, -3134.55\]–\[3624.89, 838.13, 1548.5\]\), Object\_5 \(5510.86 m, bbox \[-1928.45, -6, -3114.53\]–\[3582.41, 299.75, 1591.09\]\).
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `996.474`
- Limit: `80`
- Targets: `{"nodeNames":["Object_87","Object_43","Object_41","Object_31","Object_29"],"nodeBounds":[{"name":"Object_87","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_87","min":[-1841.7,-6,-3102.1],"max":[3502.13,860.44,2341.26],"position":[830.21,427.22,-380.42],"size":[5343.83,866.44,5443.36]},{"name":"Object_43","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_43","min":[-1443.12,29.12,-2810.99],"max":[3286.22,885.47,1767.37],"position":[921.55,457.3,-521.81],"size":[4729.34,856.35,4578.36]},{"name":"Object_41","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_41","min":[-1863.4,-6,-2766.56],"max":[3525.46,847.6,2354.68],"position":[831.03,420.8,-205.94],"size":[5388.86,853.6,5121.24]},{"name":"Object_31","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_31","min":[-1273.51,-6,-3034.54],"max":[3428.84,846.72,1906.23],"position":[1077.66,420.36,-564.16],"size":[4702.35,852.72,4940.77]},{"name":"Object_29","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_29","min":[-1773.02,-6,-2779.38],"max":[3149.85,846.72,1681.13],"position":[688.42,420.36,-549.12],"size":[4922.87,852.72,4460.51]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: Object\_87 \(866.44 m, bbox \[-1841.7, -6, -3102.1\]–\[3502.13, 860.44, 2341.26\]\), Object\_43 \(856.35 m, bbox \[-1443.12, 29.12, -2810.99\]–\[3286.22, 885.47, 1767.37\]\), Object\_41 \(853.6 m, bbox \[-1863.4, -6, -2766.56\]–\[3525.46, 847.6, 2354.68\]\), Object\_31 \(852.72 m, bbox \[-1273.51, -6, -3034.54\]–\[3428.84, 846.72, 1906.23\]\), Object\_29 \(852.72 m, bbox \[-1773.02, -6, -2779.38\]–\[3149.85, 846.72, 1681.13\]\).
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `6602.5`
- Limit: `120`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_121","Object_49","Object_39"],"nodeBounds":[{"name":"Object_3","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_3","min":[-2655.87,-111,-3572.25],"max":[4141.5,-6,3030.25],"position":[742.81,-58.5,-271],"size":[6797.37,105,6602.5]},{"name":"Object_4","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_4","min":[-1978.68,-6,-3212.16],"max":[3623.48,713.42,2373.94],"position":[822.4,353.71,-419.11],"size":[5602.16,719.42,5586.1]},{"name":"Object_121","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_121","min":[-1507.68,12.98,-3208.54],"max":[3147.91,680.28,2297.43],"position":[820.12,346.63,-455.56],"size":[4655.59,667.3,5505.97]},{"name":"Object_49","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_49","min":[-1863.4,60.12,-3123.91],"max":[3525.46,847.6,2354.68],"position":[831.03,453.86,-384.62],"size":[5388.86,787.47,5478.59]},{"name":"Object_39","path":"Sketchfab_model/Arabic+City.obj.cleaner.gles/Object_2/Object_39","min":[-1832.11,-6,-3098.43],"max":[3290.66,839.16,2361.86],"position":[729.28,416.58,-368.28],"size":[5122.77,845.16,5460.29]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: Object\_3 \(6602.5 m, bbox \[-2655.87, -111, -3572.25\]–\[4141.5, -6, 3030.25\]\), Object\_4 \(5586.1 m, bbox \[-1978.68, -6, -3212.16\]–\[3623.48, 713.42, 2373.94\]\), Object\_121 \(5505.97 m, bbox \[-1507.68, 12.98, -3208.54\]–\[3147.91, 680.28, 2297.43\]\), Object\_49 \(5478.59 m, bbox \[-1863.4, 60.12, -3123.91\]–\[3525.46, 847.6, 2354.68\]\), Object\_39 \(5460.29 m, bbox \[-1832.11, -6, -3098.43\]–\[3290.66, 839.16, 2361.86\]\).
- Original finding index: 4

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-111`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 111 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+111 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 5

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `498679922`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 6

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `498679922`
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
- Limit: `2`
- Targets: `{"nodeNames":["Object_3","Object_5","Object_4","Object_42","Object_39","Object_80","Object_48","Object_34","Object_36","Object_50"],"materialNames":["dubai_desert_aerial_view_3230306","BrickOldSharp0184_1_S_1","LoamWalls0014_S_1","LoamWalls0045_4_S_1","LoamWalls0029_S_1","LoamWalls0012_2_S_1_1","PlanksOld0002_5_S_1","Fencing_Lattice_Natural","PlanksNew0037_17_S_1"]}`
- Finding:
> Double-sided surfaces total 227886169.9065 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 8
