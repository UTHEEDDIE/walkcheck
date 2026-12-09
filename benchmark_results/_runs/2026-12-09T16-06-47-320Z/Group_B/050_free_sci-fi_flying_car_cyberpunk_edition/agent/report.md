# Walkcheck repair report

- Verdict: REJECT
- Source: `free_sci-fi_flying_car_cyberpunk_edition.glb`
- Source SHA-256: `661e94d0c78a4dbdf61ca97d8fef03031cf29b0cc6cd90b0fbfe81a87f884f09`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 444173
- Draw calls: 75
- Estimated VRAM (MiB): 56.06
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 2048
- Scene bounds size (m): `[27.78,12.21,64.33]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (8)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `444173`
- Limit: `50000`
- Targets: `{"nodeNames":["Object_27","Object_77","Object_95","Object_69","Object_5"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_27 \(51,742 tris\), Object\_77 \(45,721 tris\), Object\_95 \(42,103 tris\), Object\_69 \(36,364 tris\), Object\_5 \(33,620 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `75`
- Limit: `16`
- Targets: `{"nodeNames":["Object_101","Object_103","Object_105","Object_107","Object_109"],"materialNames":["Emission.002","Material.002","Beta_HighLimbsGeoSG3.001","Material.010","Metal","Material.003","Material.011","Material.001","Material.004","Space_Gray_Metal.001"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_101 \(1 primitives\), Object\_103 \(1 primitives\), Object\_105 \(1 primitives\), Object\_107 \(1 primitives\), Object\_109 \(1 primitives\). Top materials by primitive count: Emission.002 \(28\), Material.002 \(8\), Beta\_HighLimbsGeoSG3.001 \(7\), Material.010 \(7\), Metal \(6\). Merge enough groups to save at least 59 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `56.0641`
- Limit: `32`
- Targets: `{"textureNames":["Texture 1 [texture 0] 2048x2048 21.28 MiB","Texture 2 [texture 1] 2048x2048 21.28 MiB","Texture 3 [texture 2] 2048x2048 21.28 MiB","Texture 4 [texture 3] 2048x2048 21.28 MiB","Texture 5 [texture 4] 2048x2048 21.28 MiB"],"nodeNames":["Object_27","Object_77","Object_95","Object_69","Object_5"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 1 \[texture 0\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 2 \[texture 1\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 3 \[texture 2\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 4 \[texture 3\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 5 \[texture 4\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 2

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `27.7758`
- Limit: `20`
- Targets: `{"nodeNames":["Object_27","Object_77","Object_93","Object_153","Object_89"],"nodeBounds":[{"name":"Object_27","path":"Sketchfab_model/root/GLTF_SceneRootNode/L1_74/Object_2_11/Object_27","min":[-13.86,-0.01,-31.74],"max":[13.89,12.2,7.05],"position":[0.01,6.09,-12.35],"size":[27.75,12.21,38.8]},{"name":"Object_77","path":"Sketchfab_model/root/GLTF_SceneRootNode/L1_74/Object_5_36/Object_77","min":[-13.86,0.06,4.36],"max":[13.88,12.04,32],"position":[0.01,6.05,18.18],"size":[27.74,11.97,27.64]},{"name":"Object_93","path":"Sketchfab_model/root/GLTF_SceneRootNode/L1_74/Object_6_44/Object_93","min":[-13.58,0.15,-29.13],"max":[13.59,6.84,31.01],"position":[0.01,3.5,0.94],"size":[27.17,6.69,60.14]},{"name":"Object_153","path":"Sketchfab_model/root/GLTF_SceneRootNode/Cube_75/Object_153","min":[-11.65,0.57,-31.55],"max":[11.43,5.06,-25.22],"position":[-0.11,2.81,-28.39],"size":[23.08,4.49,6.33]},{"name":"Object_89","path":"Sketchfab_model/root/GLTF_SceneRootNode/L1_74/Object_58_42/Object_89","min":[-11.45,0.11,-31.92],"max":[11.47,1.17,-29.45],"position":[0.01,0.64,-30.68],"size":[22.92,1.06,2.47]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: Object\_27 \(27.75 m, bbox \[-13.86, -0.01, -31.74\]–\[13.89, 12.2, 7.05\]\), Object\_77 \(27.74 m, bbox \[-13.86, 0.06, 4.36\]–\[13.88, 12.04, 32\]\), Object\_93 \(27.17 m, bbox \[-13.58, 0.15, -29.13\]–\[13.59, 6.84, 31.01\]\), Object\_153 \(23.08 m, bbox \[-11.65, 0.57, -31.55\]–\[11.43, 5.06, -25.22\]\), Object\_89 \(22.92 m, bbox \[-11.45, 0.11, -31.92\]–\[11.47, 1.17, -29.45\]\).
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `64.3275`
- Limit: `20`
- Targets: `{"nodeNames":["Object_93","Object_27","Object_77","Object_5","Object_69"],"nodeBounds":[{"name":"Object_93","path":"Sketchfab_model/root/GLTF_SceneRootNode/L1_74/Object_6_44/Object_93","min":[-13.58,0.15,-29.13],"max":[13.59,6.84,31.01],"position":[0.01,3.5,0.94],"size":[27.17,6.69,60.14]},{"name":"Object_27","path":"Sketchfab_model/root/GLTF_SceneRootNode/L1_74/Object_2_11/Object_27","min":[-13.86,-0.01,-31.74],"max":[13.89,12.2,7.05],"position":[0.01,6.09,-12.35],"size":[27.75,12.21,38.8]},{"name":"Object_77","path":"Sketchfab_model/root/GLTF_SceneRootNode/L1_74/Object_5_36/Object_77","min":[-13.86,0.06,4.36],"max":[13.88,12.04,32],"position":[0.01,6.05,18.18],"size":[27.74,11.97,27.64]},{"name":"Object_5","path":"Sketchfab_model/root/GLTF_SceneRootNode/L1_74/Object_1_0/Object_5","min":[2.59,0,-10.9],"max":[13.89,11.89,6.98],"position":[8.24,5.95,-1.96],"size":[11.3,11.89,17.88]},{"name":"Object_69","path":"Sketchfab_model/root/GLTF_SceneRootNode/L1_74/Object_4_32/Object_69","min":[-13.88,0,-10.9],"max":[-2.6,11.89,6.98],"position":[-8.24,5.95,-1.96],"size":[11.28,11.89,17.88]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: Object\_93 \(60.14 m, bbox \[-13.58, 0.15, -29.13\]–\[13.59, 6.84, 31.01\]\), Object\_27 \(38.8 m, bbox \[-13.86, -0.01, -31.74\]–\[13.89, 12.2, 7.05\]\), Object\_77 \(27.64 m, bbox \[-13.86, 0.06, 4.36\]–\[13.88, 12.04, 32\]\), Object\_5 \(17.88 m, bbox \[2.59, 0, -10.9\]–\[13.89, 11.89, 6.98\]\), Object\_69 \(17.88 m, bbox \[-13.88, 0, -10.9\]–\[-2.6, 11.89, 6.98\]\).
- Original finding index: 4

### [WARN] `GLTF_KHR_MATERIALS_EMISSIVE_STRENGTH_ZERO_FACTOR`

- Layer: `L0`
- Agent: `—`
- Measured: `KHR_MATERIALS_EMISSIVE_STRENGTH_ZERO_FACTOR`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Emissive strength has no effect when the emissive factor is zero or undefined.
- Suggested fix:
> Open /materials/11/extensions/KHR\_materials\_emissive\_strength in the glTF JSON and review this validator finding.
- Original finding index: 5

### [WARN] `L2_DEGENERATE_TRIANGLES`

- Layer: `L2`
- Agent: `—`
- Measured: `9`
- Limit: `0`
- Targets: `{"nodeNames":["Object_77"]}`
- Finding:
> Found 9 zero-area or non-finite triangle\(s\) across 1 mesh node\(s\).
- Suggested fix:
> Remove degenerate faces and duplicate vertices before export; they waste triangles and can break normals/tangents.
- Original finding index: 6

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `8995.6347`
- Limit: `2`
- Targets: `{"nodeNames":["Object_93","Object_27","Object_77","Object_5","Object_69","Object_153","Object_97","Object_95","Object_127","Object_7"],"materialNames":["Material.006","Material.009","Material.007","Material.002","Material.008","Material","Material.003","Material.010","Material.004","Space_Gray_Metal.001"]}`
- Finding:
> Double-sided surfaces total 8995.6347 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 7
