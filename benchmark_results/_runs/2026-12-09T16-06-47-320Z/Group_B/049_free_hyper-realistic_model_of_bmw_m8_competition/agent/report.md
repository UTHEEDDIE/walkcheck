# Walkcheck repair report

- Verdict: REJECT
- Source: `free_hyper-realistic_model_of_bmw_m8_competition.glb`
- Source SHA-256: `201bf372c32fbec96e7287a1ad9acaed5a9ef65a4924e30e02e66c96cb8c6b59`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 1190862
- Draw calls: 55
- Estimated VRAM (MiB): 53.25
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 2048
- Scene bounds size (m): `[2.16,1.34,4.98]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (6)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `1190862`
- Limit: `50000`
- Targets: `{"nodeNames":["Object_48_rim.001_0","Object_50_rim.001_0","Object_52_rim.001_0","Object_54_rim.001_0","Object_29_BMW_M8RewardRecycled_2020Coloured_Material_0"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_48\_rim.001\_0 \(121,241 tris\), Object\_50\_rim.001\_0 \(121,241 tris\), Object\_52\_rim.001\_0 \(121,241 tris\), Object\_54\_rim.001\_0 \(121,241 tris\), Object\_29\_BMW\_M8RewardRecycled\_2020Coloured\_Material\_0 \(73,728 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `55`
- Limit: `16`
- Targets: `{"nodeNames":["Object_48_rim.001_0","Object_50_rim.001_0","Object_52_rim.001_0","Object_54_rim.001_0","Object_10_BMW_M8RewardRecycled_2020Grille5A_Material_0"],"materialNames":["rim.001","BMW_M8RewardRecycled_2020Paint_Material","BMW_M8RewardRecycled_2020Carbon1_Material","BMW_M8RewardRecycled_2020Coloured_Material","BMW_M8RewardRecycled_2020Base_Material","BMW_M8RewardRecycled_2020EngineA_Material","BMW_M8RewardRecycled_2020InteriorA_Material","badge.001","BMW_M8RewardRecycled_2020BadgeB_Material","BMW_M8RewardRecycled_2020Grille2A_Material"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_48\_rim.001\_0 \(2 primitives\), Object\_50\_rim.001\_0 \(2 primitives\), Object\_52\_rim.001\_0 \(2 primitives\), Object\_54\_rim.001\_0 \(2 primitives\), Object\_10\_BMW\_M8RewardRecycled\_2020Grille5A\_Material\_0 \(1 primitives\). Top materials by primitive count: rim.001 \(12\), BMW\_M8RewardRecycled\_2020Paint\_Material \(8\), BMW\_M8RewardRecycled\_2020Carbon1\_Material \(5\), BMW\_M8RewardRecycled\_2020Coloured\_Material \(5\), BMW\_M8RewardRecycled\_2020Base\_Material \(2\). Merge enough groups to save at least 39 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `53.2512`
- Limit: `32`
- Targets: `{"textureNames":["Texture 22 [texture 21] 2048x2048 21.28 MiB","Texture 24 [texture 23] 2048x2048 21.28 MiB","Texture 23 [texture 22] 1024x1024 5.32 MiB","Texture 1 [texture 0] 512x512 1.33 MiB","Texture 3 [texture 2] 512x512 1.33 MiB"],"nodeNames":["Object_48_rim.001_0","Object_50_rim.001_0","Object_52_rim.001_0","Object_54_rim.001_0","Object_29_BMW_M8RewardRecycled_2020Coloured_Material_0"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 22 \[texture 21\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 24 \[texture 23\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 23 \[texture 22\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective - Texture 1 \[texture 0\], 512×512: 1.33 MiB raw RGBA8; about 0.33 MiB effective - Texture 3 \[texture 2\], 512×512: 1.33 MiB raw RGBA8; about 0.33 MiB effective
- Original finding index: 2

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Object_45_BMW_M8RewardRecycled_2020Window_Material_0"],"materialNames":["BMW_M8RewardRecycled_2020Window_Material"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 3

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `102.2576`
- Limit: `2`
- Targets: `{"nodeNames":["Object_36_BMW_M8RewardRecycled_2020InteriorA_Material_0","Object_5_BMW_M8RewardRecycled_2020Base_Material_0","Object_33_BMW_M8RewardRecycled_2020EngineA_Material_0","Object_39_BMW_M8RewardRecycled_2020Paint_Material_0","Object_40_BMW_M8RewardRecycled_2020Paint_Material_0","Object_26_BMW_M8RewardRecycled_2020Coloured_Material_0","Object_45_BMW_M8RewardRecycled_2020Window_Material_0","Object_23_BMW_M8RewardRecycled_2020Carbon1_Material_0","Object_57_tire.001_0","Object_22_BMW_M8RewardRecycled_2020Carbon1_Material_0"],"materialNames":["BMW_M8RewardRecycled_2020InteriorA_Material","BMW_M8RewardRecycled_2020Base_Material","BMW_M8RewardRecycled_2020EngineA_Material","BMW_M8RewardRecycled_2020Paint_Material","BMW_M8RewardRecycled_2020Coloured_Material","BMW_M8RewardRecycled_2020Window_Material","BMW_M8RewardRecycled_2020Carbon1_Material","tire.001","BMW_M8RewardRecycled_2020LightA_Material","rim.001"]}`
- Finding:
> Double-sided surfaces total 102.2576 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 4

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.1142`
- Limit: `0.05`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 0.1142 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.1142 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 5
