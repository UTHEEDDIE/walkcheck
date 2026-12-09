# Walkcheck repair report

- Verdict: REJECT
- Source: `san_francisco_city.glb`
- Source SHA-256: `fc21ce5b043b3d28d43f25400bec5a306f2b9235c5bd01043c68c23f595a6531`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 92578
- Draw calls: 20
- Estimated VRAM (MiB): 209.76
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 4096
- Scene bounds size (m): `[5282.52,997.89,5282.52]`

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
- Input triangles: 92578

## Findings (9)

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `209.7642`
- Limit: `128`
- Targets: `{"textureNames":["Texture 5 [texture 4] 4096x4096 85.12 MiB","Texture 6 [texture 5] 4096x4096 85.12 MiB","Texture 7 [texture 6] 4096x4096 85.12 MiB","Texture 8 [texture 7] 4096x4096 85.12 MiB","Texture 1 [texture 0] 2048x2048 21.28 MiB"],"nodeNames":["Object_13","Object_16","Object_15","Object_14","Object_12"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 5 \[texture 4\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 6 \[texture 5\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 7 \[texture 6\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 8 \[texture 7\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 1 \[texture 0\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 0

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 5 [texture 4] 4096x4096 85.12 MiB","Texture 6 [texture 5] 4096x4096 85.12 MiB","Texture 7 [texture 6] 4096x4096 85.12 MiB","Texture 8 [texture 7] 4096x4096 85.12 MiB","Texture 1 [texture 0] 2048x2048 21.28 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 5 \[texture 4\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 6 \[texture 5\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 7 \[texture 6\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 8 \[texture 7\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 1 \[texture 0\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 1

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `5282.5215`
- Limit: `120`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_5","Object_20","Object_21"],"nodeBounds":[{"name":"Object_3","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_3","min":[-2641.26,-111.02,-2641.26],"max":[2641.26,2.32,2641.26],"position":[0,-54.35,0],"size":[5282.52,113.34,5282.52]},{"name":"Object_4","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_4","min":[-956.21,-56.53,-1082.19],"max":[1006.73,85.87,68.93],"position":[25.26,14.67,-506.63],"size":[1962.94,142.41,1151.11]},{"name":"Object_5","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_5","min":[-770.7,-18.32,-394.5],"max":[786.3,36.67,391.52],"position":[7.8,9.18,-1.49],"size":[1557,54.99,786.02]},{"name":"Object_20","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_20","min":[-744.4,-1.31,-52.03],"max":[785.16,106.7,377.14],"position":[20.38,52.69,162.56],"size":[1529.56,108.01,429.17]},{"name":"Object_21","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_21","min":[-703.76,0,-1825.78],"max":[786.04,886.87,-122.16],"position":[41.14,443.44,-973.97],"size":[1489.8,886.87,1703.62]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: Object\_3 \(5282.52 m, bbox \[-2641.26, -111.02, -2641.26\]–\[2641.26, 2.32, 2641.26\]\), Object\_4 \(1962.94 m, bbox \[-956.21, -56.53, -1082.19\]–\[1006.73, 85.87, 68.93\]\), Object\_5 \(1557 m, bbox \[-770.7, -18.32, -394.5\]–\[786.3, 36.67, 391.52\]\), Object\_20 \(1529.56 m, bbox \[-744.4, -1.31, -52.03\]–\[785.16, 106.7, 377.14\]\), Object\_21 \(1489.8 m, bbox \[-703.76, 0, -1825.78\]–\[786.04, 886.87, -122.16\]\).
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `997.8897`
- Limit: `80`
- Targets: `{"nodeNames":["Object_21","Object_6","Object_7","Object_17","Object_13"],"nodeBounds":[{"name":"Object_21","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_21","min":[-703.76,0,-1825.78],"max":[786.04,886.87,-122.16],"position":[41.14,443.44,-973.97],"size":[1489.8,886.87,1703.62]},{"name":"Object_6","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_6","min":[-717.54,0,-312.51],"max":[760.58,826.67,283.71],"position":[21.52,413.34,-14.4],"size":[1478.12,826.67,596.23]},{"name":"Object_7","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_7","min":[-607.19,0,-269.85],"max":[554.54,826.67,207.06],"position":[-26.33,413.34,-31.4],"size":[1161.73,826.67,476.91]},{"name":"Object_17","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_17","min":[-716.71,-3.53,-307.79],"max":[758.42,709.6,280.93],"position":[20.86,353.04,-13.43],"size":[1475.12,713.13,588.72]},{"name":"Object_13","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_13","min":[-432.98,0,-269.85],"max":[145.68,712.18,-30.09],"position":[-143.65,356.09,-149.97],"size":[578.65,712.18,239.75]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: Object\_21 \(886.87 m, bbox \[-703.76, 0, -1825.78\]–\[786.04, 886.87, -122.16\]\), Object\_6 \(826.67 m, bbox \[-717.54, 0, -312.51\]–\[760.58, 826.67, 283.71\]\), Object\_7 \(826.67 m, bbox \[-607.19, 0, -269.85\]–\[554.54, 826.67, 207.06\]\), Object\_17 \(713.13 m, bbox \[-716.71, -3.53, -307.79\]–\[758.42, 709.6, 280.93\]\), Object\_13 \(712.18 m, bbox \[-432.98, 0, -269.85\]–\[145.68, 712.18, -30.09\]\).
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `5282.5215`
- Limit: `120`
- Targets: `{"nodeNames":["Object_3","Object_21","Object_22","Object_4","Object_5"],"nodeBounds":[{"name":"Object_3","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_3","min":[-2641.26,-111.02,-2641.26],"max":[2641.26,2.32,2641.26],"position":[0,-54.35,0],"size":[5282.52,113.34,5282.52]},{"name":"Object_21","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_21","min":[-703.76,0,-1825.78],"max":[786.04,886.87,-122.16],"position":[41.14,443.44,-973.97],"size":[1489.8,886.87,1703.62]},{"name":"Object_22","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_22","min":[-685.14,194.4,-1635.73],"max":[643.24,868,-206.4],"position":[-20.95,531.2,-921.06],"size":[1328.38,673.6,1429.33]},{"name":"Object_4","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_4","min":[-956.21,-56.53,-1082.19],"max":[1006.73,85.87,68.93],"position":[25.26,14.67,-506.63],"size":[1962.94,142.41,1151.11]},{"name":"Object_5","path":"Sketchfab_model/gg.obj.cleaner.materialmerger.gles/Object_2/Object_5","min":[-770.7,-18.32,-394.5],"max":[786.3,36.67,391.52],"position":[7.8,9.18,-1.49],"size":[1557,54.99,786.02]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: Object\_3 \(5282.52 m, bbox \[-2641.26, -111.02, -2641.26\]–\[2641.26, 2.32, 2641.26\]\), Object\_21 \(1703.62 m, bbox \[-703.76, 0, -1825.78\]–\[786.04, 886.87, -122.16\]\), Object\_22 \(1429.33 m, bbox \[-685.14, 194.4, -1635.73\]–\[643.24, 868, -206.4\]\), Object\_4 \(1151.11 m, bbox \[-956.21, -56.53, -1082.19\]–\[1006.73, 85.87, 68.93\]\), Object\_5 \(786.02 m, bbox \[-770.7, -18.32, -394.5\]–\[786.3, 36.67, 391.52\]\).
- Original finding index: 4

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-111.0183`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 111.0183 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+111.0183 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 5

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `310076881`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 6

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `310076881`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 7

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `30383694.5185`
- Limit: `2`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_5","Object_21","Object_7","Object_17","Object_13","Object_20","Object_6","Object_8"],"materialNames":["agia","tierra","Base_y_Calles","Puente","Concreto_edifs","Edifs_Cristal","Edifs_chicos"]}`
- Finding:
> Double-sided surfaces total 30383694.5185 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 8
