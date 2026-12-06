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
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 2 \[texture 1\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 3 \[texture 2\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 4 \[texture 3\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 5 \[texture 4\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 2

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `27.7758`
- Limit: `20`
- Targets: `{"nodeNames":["Object_27","Object_77","Object_93"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `64.3275`
- Limit: `20`
- Targets: `{"nodeNames":["Object_93","Object_27","Object_77"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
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
- Limit: `10`
- Targets: `{"nodeNames":["Object_5","Object_7","Object_27","Object_69","Object_73","Object_77","Object_89","Object_93","Object_95","Object_97"],"materialNames":["Material.002","Material.010","Material.009","Material.008","Material.007","Material.006","Material.003","Material.011","Space_Gray_Metal.001","Beta_HighLimbsGeoSG3.001"]}`
- Finding:
> Double-sided surfaces total 8995.6347 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 7
