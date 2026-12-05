# Walkcheck repair report

- Verdict: REJECT
- Source: `free_hyper-realistic_model_of_bmw_m8_competition.glb`
- Source SHA-256: `201bf372c32fbec96e7287a1ad9acaed5a9ef65a4924e30e02e66c96cb8c6b59`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 1190862
- Draw calls: 55
- Estimated VRAM (MiB): 53.25
- Walkable area (%): 100
- Floor openings: 2
- Navigation mesh polygons: 3
- Largest texture (px): 2048
- Scene bounds size (m): `[2.16,1.34,4.98]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 100
- Navigation mesh polygons: 3
- Input triangles: 1190862

## Findings (12)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `1190862`
- Limit: `150000`
- Targets: `{"nodeNames":["Object_48_rim.001_0","Object_50_rim.001_0","Object_52_rim.001_0","Object_54_rim.001_0","Object_29_BMW_M8RewardRecycled_2020Coloured_Material_0"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_48\_rim.001\_0 \(121,241 tris\), Object\_50\_rim.001\_0 \(121,241 tris\), Object\_52\_rim.001\_0 \(121,241 tris\), Object\_54\_rim.001\_0 \(121,241 tris\), Object\_29\_BMW\_M8RewardRecycled\_2020Coloured\_Material\_0 \(73,728 tris\).
- Original finding index: 0

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `53.2512`
- Limit: `48`
- Targets: `{"textureNames":["Texture 22 [texture 21] 2048x2048 21.28 MiB","Texture 24 [texture 23] 2048x2048 21.28 MiB","Texture 23 [texture 22] 1024x1024 5.32 MiB","Texture 1 [texture 0] 512x512 1.33 MiB","Texture 3 [texture 2] 512x512 1.33 MiB"],"nodeNames":["Object_48_rim.001_0","Object_50_rim.001_0","Object_52_rim.001_0","Object_54_rim.001_0","Object_29_BMW_M8RewardRecycled_2020Coloured_Material_0"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 22 \[texture 21\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 24 \[texture 23\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 23 \[texture 22\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
> - Texture 1 \[texture 0\], 512×512: 1.33 MiB raw RGBA8; about 0.33 MiB effective
> - Texture 3 \[texture 2\], 512×512: 1.33 MiB raw RGBA8; about 0.33 MiB effective
- Original finding index: 1

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.1`
- Limit: `0`
- Position (meters): `[-0.63,0.84,1.38]`
- Targets: `{"nodeNames":["Object_52_rim.001_0","Object_50_rim.001_0","Object_55_rim.001_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 2

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.1`
- Limit: `0`
- Position (meters): `[0.63,0.84,1.38]`
- Targets: `{"nodeNames":["Object_55_rim.001_0","Object_50_rim.001_0","Object_54_rim.001_0"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 3

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-0.030409979513063956,0.8357946026790071,-1.4207942610055113]`
- Targets: `{"nodeNames":["Sketchfab_model","untitled.fbx","RootNode"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 4

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 5

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 6

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `4.27`
- Limit: `12`
- Position (meters): `[-0.014979962649657551,1.0560025846913736,0.02348904422214433]`
- Finding:
> The total agent-valid navmesh area is only 4.27 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 7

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
- Original finding index: 8

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `102.2576`
- Limit: `10`
- Targets: `{"nodeNames":["Object_5_BMW_M8RewardRecycled_2020Base_Material_0","Object_36_BMW_M8RewardRecycled_2020InteriorA_Material_0"],"materialNames":["BMW_M8RewardRecycled_2020Base_Material","BMW_M8RewardRecycled_2020InteriorA_Material"]}`
- Finding:
> Double-sided surfaces total 102.2576 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 6.12 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.54,1,0.72]`
- Targets: `{"nodeNames":["Object_50_rim.001_0"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 6.12 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 0.72 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.54,1.17,0.38]`
- Targets: `{"nodeNames":["Object_50_rim.001_0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 0.72 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11
