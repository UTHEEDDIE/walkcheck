# Walkcheck repair report

- Verdict: REJECT
- Source: `employee_set_-_office_furniture.glb`
- Source SHA-256: `1644c969a7143b6659bb81f6cea26e7aef966f2be7eb288907ea1f25f501cb66`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 858582
- Draw calls: 42
- Estimated VRAM (MiB): 44.79
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 2048
- Scene bounds size (m): `[63.55,39.21,105.33]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (7)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `858582`
- Limit: `50000`
- Targets: `{"nodeNames":["Object_2","Object_35","Object_12","Object_22","Object_15"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_2 \(114,414 tris\), Object\_35 \(107,632 tris\), Object\_12 \(80,642 tris\), Object\_22 \(62,396 tris\), Object\_15 \(61,285 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `42`
- Limit: `16`
- Targets: `{"nodeNames":["Object_10","Object_11","Object_12","Object_13","Object_14"],"materialNames":["wire_086086086","wire_073073073","wire_034034034","wire_012012012","wire_177148027","wire_149149149","wire_007007007","wire_057008136","wire_088177027","wire_115115115"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_10 \(1 primitives\), Object\_11 \(1 primitives\), Object\_12 \(1 primitives\), Object\_13 \(1 primitives\), Object\_14 \(1 primitives\). Top materials by primitive count: wire\_086086086 \(11\), wire\_073073073 \(10\), wire\_034034034 \(7\), wire\_012012012 \(3\), wire\_177148027 \(3\). Merge enough groups to save at least 26 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `44.7859`
- Limit: `32`
- Targets: `{"textureNames":["Texture 2 [texture 1] 2048x2048 21.28 MiB","Texture 5 [texture 4] 2048x2048 21.28 MiB","Texture 1 [texture 0] 1024x1024 5.32 MiB","Texture 4 [texture 3] 1024x1024 5.32 MiB","Texture 6 [texture 5] 1024x1024 5.32 MiB"],"nodeNames":["Object_2","Object_35","Object_12","Object_22","Object_15"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 2 \[texture 1\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 5 \[texture 4\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 1 \[texture 0\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective - Texture 4 \[texture 3\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective - Texture 6 \[texture 5\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
- Original finding index: 2

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `63.5516`
- Limit: `20`
- Targets: `{"nodeNames":["Object_36","Object_37","Object_38","Object_33","Object_32"],"nodeBounds":[{"name":"Object_36","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_36","min":[-31.63,0.25,-24.74],"max":[31.78,30.28,25.25],"position":[0.07,15.26,0.26],"size":[63.41,30.04,50]},{"name":"Object_37","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_37","min":[-31.63,0.06,-24.74],"max":[31.78,26.43,25.25],"position":[0.07,13.24,0.26],"size":[63.41,26.37,50]},{"name":"Object_38","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_38","min":[-31.47,0.75,-52.66],"max":[29.27,33.1,52.66],"position":[-1.1,16.92,0],"size":[60.74,32.35,105.33]},{"name":"Object_33","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_33","min":[-30.86,0.74,-52.65],"max":[29.27,33.17,52.65],"position":[-0.79,16.96,0],"size":[60.13,32.43,105.31]},{"name":"Object_32","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_32","min":[-31.46,0.73,-52.66],"max":[22.7,32.87,14.66],"position":[-4.38,16.8,-19],"size":[54.16,32.14,67.32]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: Object\_36 \(63.41 m, bbox \[-31.63, 0.25, -24.74\]–\[31.78, 30.28, 25.25\]\), Object\_37 \(63.41 m, bbox \[-31.63, 0.06, -24.74\]–\[31.78, 26.43, 25.25\]\), Object\_38 \(60.74 m, bbox \[-31.47, 0.75, -52.66\]–\[29.27, 33.1, 52.66\]\), Object\_33 \(60.13 m, bbox \[-30.86, 0.74, -52.65\]–\[29.27, 33.17, 52.65\]\), Object\_32 \(54.16 m, bbox \[-31.46, 0.73, -52.66\]–\[22.7, 32.87, 14.66\]\).
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `39.21`
- Limit: `20`
- Targets: `{"nodeNames":["Object_2","Object_3","Object_17","Object_20","Object_16"],"nodeBounds":[{"name":"Object_2","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_2","min":[-3.84,0,19.27],"max":[19.04,37.41,45.11],"position":[7.6,18.7,32.19],"size":[22.89,37.41,25.84]},{"name":"Object_3","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_3","min":[-3.52,0,21.23],"max":[19.29,37.41,40.68],"position":[7.88,18.7,30.95],"size":[22.81,37.41,19.45]},{"name":"Object_17","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_17","min":[-28.41,1.17,-32.54],"max":[-17.63,38.28,38.27],"position":[-23.02,19.72,2.86],"size":[10.78,37.12,70.82]},{"name":"Object_20","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_20","min":[-28.38,1.17,-36.25],"max":[-17.7,38.28,38.2],"position":[-23.04,19.73,0.97],"size":[10.68,37.11,74.45]},{"name":"Object_16","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_16","min":[-28.66,3.51,15.02],"max":[-17.72,38.38,36.15],"position":[-23.19,20.95,25.58],"size":[10.94,34.87,21.13]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: Object\_2 \(37.41 m, bbox \[-3.84, 0, 19.27\]–\[19.04, 37.41, 45.11\]\), Object\_3 \(37.41 m, bbox \[-3.52, 0, 21.23\]–\[19.29, 37.41, 40.68\]\), Object\_17 \(37.12 m, bbox \[-28.41, 1.17, -32.54\]–\[-17.63, 38.28, 38.27\]\), Object\_20 \(37.11 m, bbox \[-28.38, 1.17, -36.25\]–\[-17.7, 38.28, 38.2\]\), Object\_16 \(34.87 m, bbox \[-28.66, 3.51, 15.02\]–\[-17.72, 38.38, 36.15\]\).
- Original finding index: 4

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `105.3282`
- Limit: `20`
- Targets: `{"nodeNames":["Object_38","Object_31","Object_33","Object_13","Object_11"],"nodeBounds":[{"name":"Object_38","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_38","min":[-31.47,0.75,-52.66],"max":[29.27,33.1,52.66],"position":[-1.1,16.92,0],"size":[60.74,32.35,105.33]},{"name":"Object_31","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_31","min":[-31.47,0.73,-52.65],"max":[13.7,32.77,52.66],"position":[-8.89,16.75,0.01],"size":[45.17,32.04,105.32]},{"name":"Object_33","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_33","min":[-30.86,0.74,-52.65],"max":[29.27,33.17,52.65],"position":[-0.79,16.96,0],"size":[60.13,32.43,105.31]},{"name":"Object_13","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_13","min":[-28.36,18.75,-50.78],"max":[-9.95,28.81,50.76],"position":[-19.16,23.78,-0.01],"size":[18.41,10.06,101.54]},{"name":"Object_11","path":"Sketchfab_model/Office-Furniture244.obj.cleaner.materialmerger.gles/Object_11","min":[-28.36,18.75,-50.58],"max":[-9.55,28.95,50.76],"position":[-18.96,23.85,0.09],"size":[18.81,10.2,101.34]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: Object\_38 \(105.33 m, bbox \[-31.47, 0.75, -52.66\]–\[29.27, 33.1, 52.66\]\), Object\_31 \(105.32 m, bbox \[-31.47, 0.73, -52.65\]–\[13.7, 32.77, 52.66\]\), Object\_33 \(105.31 m, bbox \[-30.86, 0.74, -52.65\]–\[29.27, 33.17, 52.65\]\), Object\_13 \(101.54 m, bbox \[-28.36, 18.75, -50.78\]–\[-9.95, 28.81, 50.76\]\), Object\_11 \(101.34 m, bbox \[-28.36, 18.75, -50.58\]–\[-9.55, 28.95, 50.76\]\).
- Original finding index: 5

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `52852.9654`
- Limit: `2`
- Targets: `{"nodeNames":["Object_38","Object_37","Object_31","Object_33","Object_13","Object_40","Object_39","Object_2","Object_5","Object_4"],"materialNames":["wire_086086086","wire_012012012","wire_149149149","wire_057008136","wire_007007007","wire_034034034","wire_088177027","wire_153228184","wire_115115115","wire_198225087"]}`
- Finding:
> Double-sided surfaces total 52852.9654 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 6
