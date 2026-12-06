# Walkcheck repair report

- Verdict: REJECT
- Source: `cyberpunk_city.glb`
- Source SHA-256: `7b3965fc54e4d42bbce988d1147f7737a695e37714af26ea38d4dbc6f390c6e9`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 1257909
- Draw calls: 68
- Estimated VRAM (MiB): 574.18
- Walkable area (%): 25.42
- Floor openings: 0
- Navigation mesh polygons: 11
- Largest texture (px): 8192
- Scene bounds size (m): `[29.84,20.54,15.74]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 25.42
- Navigation mesh polygons: 11
- Input triangles: 1257909

## Findings (13)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `1257909`
- Limit: `350000`
- Targets: `{"nodeNames":["Object_110","Object_128","Object_14","Object_122","Object_138"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_110 \(45,491 tris\), Object\_128 \(44,384 tris\), Object\_14 \(44,072 tris\), Object\_122 \(43,675 tris\), Object\_138 \(42,922 tris\).
- Original finding index: 0

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `574.1826`
- Limit: `128`
- Targets: `{"textureNames":["Texture 3 [texture 2] 8192x8192 340.48 MiB","Texture 9 [texture 8] 8192x8192 340.48 MiB","Texture 10 [texture 9] 8192x8192 340.48 MiB","Texture 12 [texture 11] 8192x8192 340.48 MiB","Texture 1 [texture 0] 4096x4096 85.12 MiB"],"nodeNames":["Object_110","Object_128","Object_14","Object_122","Object_138"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 3 \[texture 2\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
> - Texture 9 \[texture 8\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
> - Texture 10 \[texture 9\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
> - Texture 12 \[texture 11\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 1

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `8192`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 3 [texture 2] 8192x8192 340.48 MiB","Texture 9 [texture 8] 8192x8192 340.48 MiB","Texture 10 [texture 9] 8192x8192 340.48 MiB","Texture 12 [texture 11] 8192x8192 340.48 MiB","Texture 1 [texture 0] 4096x4096 85.12 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 3 \[texture 2\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
> - Texture 9 \[texture 8\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
> - Texture 10 \[texture 9\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
> - Texture 12 \[texture 11\], 8192×8192: 340.48 MiB raw RGBA8; about 85.12 MiB effective
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 2

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `2 node(s); 27.71 / 38.94 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[13.93,1.85,1.47]`
- Targets: `{"nodeNames":["Object_128","Object_162"],"materialNames":["material_0"]}`
- Finding:
> Found 2 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Object\_128: 69.92% exposed \(24.59 / 35.17 m²\), node center \[13.93, 1.85, 1.47\], sample points \[14.95, 1.4, 1.18\], \[15.35, 1.4, 1.33\], \[12.84, 0.88, 1.28\], \[15.74, 0.68, 0.82\], \[12.6, 0.87, 0.85\]; Object\_162: 82.66% exposed \(3.12 / 3.77 m²\), node center \[14.42, 1.85, 1.7\], sample points \[14.44, 0.68, 0.67\], \[13.92, 1.07, 0.61\], \[15.85, 0.37, 0.8\], \[15.55, 0.37, 0.6\], \[15.77, 0.37, 0.71\].
- Original finding index: 3

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `13.46`
- Limit: `20`
- Position (meters): `[4.447790253875577,0.9670818330789818,3.1786858278503325]`
- Finding:
> The total agent-valid navmesh area is only 13.46 m², below the profile minimum of 20 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 4

### [WARN] `L1_UV_OUT_OF_RANGE`

- Layer: `L1`
- Agent: `—`
- Measured: `37`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Object_14","Object_17","Object_18","Object_20","Object_29","Object_35","Object_38","Object_104","Object_107","Object_110"],"materialNames":["chrom","Material.006","glass_01","advertising_screens_texture_01","metal_black","metal_gray","material_0","white_neon"]}`
- Finding:
> UV coordinates leave \[0,1\] on a CLAMP\_TO\_EDGE texture, or contain an exporter anomaly \(\|u\| or \|v\| &gt; 100\).
- Suggested fix:
> Set wrapS/wrapT to REPEAT for tiling materials, keep UVs inside \[0,1\] for CLAMP\_TO\_EDGE textures, and repair corrupted UV exports.
- Original finding index: 5

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `3727.0565`
- Limit: `10`
- Targets: `{"nodeNames":["Object_8","Object_11","Object_17","Object_20","Object_26","Object_29","Object_32","Object_38","Object_41","Object_44"],"materialNames":["Material.007","Material.001","Material.006","glass_01","advertising_screens_texture_01","Material.003","metal_gray","Material.009","metal_black","Material.005"]}`
- Finding:
> Double-sided surfaces total 3727.0565 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 12.3 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[4.62,0.84,3.62]`
- Targets: `{"nodeNames":["Object_147"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 12.3 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 7.2 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.55,1.2,-4.23]`
- Targets: `{"nodeNames":["Object_56"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 7.2 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 1.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-11.81,11.02,-1.27]`
- Targets: `{"nodeNames":["Object_89"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 1.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 0.9 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[7.54,1.08,2.13]`
- Targets: `{"nodeNames":["Object_144"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 0.9 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 0.9 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[6.04,1.08,2.73]`
- Targets: `{"nodeNames":["Object_138"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 0.9 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `7`
- Limit: `1 connected walkable component`
- Position (meters): `[15.485948148612417,0.26401165764038503,-1.9903931195180886]`
- Targets: `{"nodeNames":["glass_03_12","glass_03_glass_02_0_13","Object_23"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[15.49, 0.26, -1.99\] \(1.26 m²\) and \[12.56, 0.19, -1.02\] \(2.52 m²\), approximately 3.08 m apart
- Original finding index: 12
