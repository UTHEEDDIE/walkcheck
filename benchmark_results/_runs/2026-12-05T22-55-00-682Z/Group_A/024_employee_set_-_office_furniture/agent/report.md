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
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 2 \[texture 1\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 5 \[texture 4\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 1 \[texture 0\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
> - Texture 4 \[texture 3\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
> - Texture 6 \[texture 5\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
- Original finding index: 2

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `63.5516`
- Limit: `20`
- Targets: `{"nodeNames":["Object_36","Object_37","Object_38"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 3

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `39.21`
- Limit: `20`
- Targets: `{"nodeNames":["Object_2","Object_3","Object_17"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 4

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `105.3282`
- Limit: `20`
- Targets: `{"nodeNames":["Object_38","Object_31","Object_33"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 5

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `52852.9654`
- Limit: `10`
- Targets: `{"nodeNames":["Object_2","Object_3","Object_4","Object_5","Object_7","Object_8","Object_9","Object_10","Object_11","Object_12"],"materialNames":["wire_149149149","wire_007007007","wire_057008136","wire_088177027","wire_115115115","wire_153228184","wire_198225087","wire_012012012","wire_034034034","wire_073073073"]}`
- Finding:
> Double-sided surfaces total 52852.9654 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 6
