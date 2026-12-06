# Walkcheck repair report

- Verdict: REJECT
- Source: `the_bathroom_free.glb`
- Source SHA-256: `277730dbbea821d4fe7fb4267f0c8e71aff6110a82e3017a7bff907147931816`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 62123
- Draw calls: 106
- Estimated VRAM (MiB): 205.45
- Walkable area (%): 58.58
- Floor openings: 1
- Navigation mesh polygons: 17
- Largest texture (px): 4096
- Scene bounds size (m): `[11.53,4.26,22.45]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 58.58
- Navigation mesh polygons: 17
- Input triangles: 55425

## Findings (15)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `106`
- Limit: `80`
- Targets: `{"nodeNames":["Bath_Bath_0","Bath.001_Bath_0","Candle_Candle_0","Candle.001_Candle_0","Candle.002_Candle_0"],"materialNames":["Wall_Trim","Cups","Door_and_windows","Fabric","Candle","Frames","Bathtube","Bath","Floor","Glass"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Bath\_Bath\_0 \(1 primitives\), Bath.001\_Bath\_0 \(1 primitives\), Candle\_Candle\_0 \(1 primitives\), Candle.001\_Candle\_0 \(1 primitives\), Candle.002\_Candle\_0 \(1 primitives\). Top materials by primitive count: Wall\_Trim \(30\), Cups \(20\), Door\_and\_windows \(19\), Fabric \(14\), Candle \(6\). Merge enough groups to save at least 26 draw calls.
- Original finding index: 0

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `205.4529`
- Limit: `48`
- Targets: `{"textureNames":["Texture 23 [texture 22] 4096x4096 85.12 MiB","Texture 24 [texture 23] 4096x4096 85.12 MiB","Texture 25 [texture 24] 4096x4096 85.12 MiB","Texture 5 [texture 4] 2048x2048 21.28 MiB","Texture 6 [texture 5] 2048x2048 21.28 MiB"],"nodeNames":["Curtain_flat_Door and windows_0","Curtain_flat.002_Door and windows_0","Candle_Candle_0","Candle.001_Candle_0","Candle.002_Candle_0"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 23 \[texture 22\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 24 \[texture 23\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 25 \[texture 24\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 5 \[texture 4\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 6 \[texture 5\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 1

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 23 [texture 22] 4096x4096 85.12 MiB","Texture 24 [texture 23] 4096x4096 85.12 MiB","Texture 25 [texture 24] 4096x4096 85.12 MiB","Texture 5 [texture 4] 2048x2048 21.28 MiB","Texture 6 [texture 5] 2048x2048 21.28 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 23 \[texture 22\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 24 \[texture 23\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 25 \[texture 24\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 5 \[texture 4\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
> - Texture 6 \[texture 5\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 2

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `4.26`
- Limit: `0`
- Position (meters): `[0.01,2.73,1.62]`
- Targets: `{"nodeNames":["Cap_Can_1.001_Cups_0","Curtain_flat.001_Door and windows_0","Fabric_Towel_folded2_Fabric_0","Cup_Ceramic_4.001_Cups_0","Curtain_flat_Door and windows_0","Wall_Dam1_long.001_Wall_Trim_0"]}`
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
- Position (meters): `[-0.11231375440618274,0.01887972024196119,0.0565333731987363]`
- Targets: `{"nodeNames":["Sketchfab_model","f23183533195409790a4349aa63eb407.fbx","RootNode"]}`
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

### [ERROR] `L4_BOTTLENECK`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.18`
- Limit: `0.9`
- Position (meters): `[1.507686245593817,0.01887972024196119,-2.4634666268012637]`
- Targets: `{"nodeNames":["Wall_Clear_Short.003","Wall_Clear_Short.003_Wall_Trim_0","Wall_Clear_long.001"]}`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 7

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `7.93`
- Limit: `12`
- Position (meters): `[-0.22315096370850854,0.0743965161075943,-1.0958232159485506]`
- Finding:
> The total agent-valid navmesh area is only 7.93 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 8

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `13`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["HookTowel_Fabric_0","Door_Door and windows_0","Curtain_flat_Door and windows_0","Fabric_ Towel_Bath_Fabric_0","Cup_Ceramic_2_Cups_0","Cup_Ceramic_4_Cups_0","HookTowel.001_Fabric_0","Door.001_Door and windows_0","Curtain_flat.001_Door and windows_0","Fabric_ Towel_Bath.001_Fabric_0"],"materialNames":["Fabric","Door_and_windows","Cups"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 9

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `457.0691`
- Limit: `10`
- Targets: `{"nodeNames":["Wall_corner_shelf_Wall_Trim_0","Wall_Clear_long_Wall_Trim_0","Wall_Dam1_long_Wall_Trim_0","Wall_Corner_Wall_Trim_0","Floor tile.001_Floor_0","Selling_top.001_Selling_Bump_0","Wall_corner_shelf.001_Wall_Trim_0","Wall_Clear_long.001_Wall_Trim_0","Wall_Dam1_long.001_Wall_Trim_0","Wall_Corner.001_Wall_Trim_0"],"materialNames":["Wall_Trim","Floor","Selling_Bump"]}`
- Finding:
> Double-sided surfaces total 457.0691 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 10

### [WARN] `L2_DETACHED_CLUSTERS`

- Layer: `L2`
- Agent: `—`
- Measured: `1`
- Limit: `≤ 5% of scene triangles and ≤ 5 detached mesh instances`
- Position (meters): `[1.51,2.08,12]`
- Targets: `{"nodeNames":["Candle_Candle_0","Bath_Bath_0","Sink_Bathtube_0","Pic 1_Frames_0","Pic 2_Frames_0","Mirror_Frames_0","Hook_Door and windows_0","HookTowel_Fabric_0","Door_Door and windows_0","Door_Hinges_Door and windows_0"]}`
- Finding:
> Detected 1 spatially detached geometry cluster\(s\); the scene may include an asset kit or forgotten objects placed aside.
- Suggested fix:
> Main cluster: 65 instance\(s\) / 40,036 triangles at \[0.44, 1.32, -0.36\]. Detached clusters: 41 instance\(s\) / 22,087 triangles at \[1.51, 2.08, 12\] \(35.55% of scene triangles\).
- Original finding index: 11

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `25`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 12

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `4`
- Limit: `1 connected walkable component`
- Position (meters): `[2.167686245593817,0.01887972024196119,6.356533373198737]`
- Targets: `{"nodeNames":["Fabric_Carpet","Fabric_Carpet_Fabric_0","Fabric_Carpet Small"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[2.17, 0.02, 6.36\] \(0.65 m²\) and \[2.29, 0.02, 8.7\] \(1.04 m²\), approximately 2.34 m apart
- Original finding index: 13

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2.72`
- Limit: `0.35`
- Position (meters): `[0.01,0.11,1.62]`
- Targets: `{"nodeNames":["Wall_Clear_long.002","Wall_Clear_long.002_Wall_Trim_0","Wall_Doorway_Door.002"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 14
