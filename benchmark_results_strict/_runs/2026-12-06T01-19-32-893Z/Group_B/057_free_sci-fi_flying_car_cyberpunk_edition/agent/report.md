# Walkcheck repair report

- Verdict: REJECT
- Source: `free_sci-fi_flying_car_cyberpunk_edition.glb`
- Source SHA-256: `661e94d0c78a4dbdf61ca97d8fef03031cf29b0cc6cd90b0fbfe81a87f884f09`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 444173
- Draw calls: 75
- Estimated VRAM (MiB): 56.06
- Walkable area (%): 45.25
- Floor openings: 2
- Navigation mesh polygons: 259
- Largest texture (px): 2048
- Scene bounds size (m): `[27.78,12.21,64.33]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 45.25
- Navigation mesh polygons: 259
- Input triangles: 444085

## Findings (22)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `444173`
- Limit: `150000`
- Targets: `{"nodeNames":["Object_27","Object_77","Object_95","Object_69","Object_5"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_27 \(51,742 tris\), Object\_77 \(45,721 tris\), Object\_95 \(42,103 tris\), Object\_69 \(36,364 tris\), Object\_5 \(33,620 tris\).
- Original finding index: 0

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `56.0641`
- Limit: `48`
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
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `64.3275`
- Limit: `50`
- Targets: `{"nodeNames":["Object_93","Object_27","Object_77"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.1`
- Limit: `0`
- Position (meters): `[5.34,7.99,-22.27]`
- Targets: `{"nodeNames":["Object_27"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 3

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `0.1`
- Limit: `0`
- Position (meters): `[-3.28,11.84,-7.41]`
- Targets: `{"nodeNames":["Object_51","Object_49"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 4

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-2.44103199005127,4.024690436881213,-30.488426379822982]`
- Targets: `{"nodeNames":["Cube_75","Object_153"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 5

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 6

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 7

### [ERROR] `L4_BOTTLENECK`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.54`
- Limit: `0.9`
- Position (meters): `[12.258761824381718,7.672705352432869,13.342089084094539]`
- Targets: `{"nodeNames":["Sketchfab_model","root","GLTF_SceneRootNode"]}`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 8

### [WARN] `GLTF_KHR_MATERIALS_EMISSIVE_STRENGTH_ZERO_FACTOR`

- Layer: `L0`
- Agent: `—`
- Measured: `KHR_MATERIALS_EMISSIVE_STRENGTH_ZERO_FACTOR`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Emissive strength has no effect when the emissive factor is zero or undefined.
- Suggested fix:
> Open /materials/11/extensions/KHR\_materials\_emissive\_strength in the glTF JSON and review this validator finding.
- Original finding index: 9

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
- Original finding index: 10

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
- Original finding index: 11

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 12

### [WARN] `L4_NAVMESH_BUILD_WARNINGS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1`
- Limit: `no navmesh build warnings`
- Finding:
> The navmesh generator reported build warnings.
- Suggested fix:
> Review the reported warnings; some links or detail may have been dropped.
- Original finding index: 13

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 44.16 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-6.77,9.31,-1.49]`
- Targets: `{"nodeNames":["Object_69"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 44.16 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 14

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 44.16 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[6.77,9.21,-1.43]`
- Targets: `{"nodeNames":["Object_77"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 44.16 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 15

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 16.56 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.76,8.98,-19.77]`
- Targets: `{"nodeNames":["Object_27"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 16.56 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 16

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `10 edge(s); 15.72 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[6.19,7.83,-22.36]`
- Targets: `{"nodeNames":["Object_27"]}`
- Finding:
> Found 10 unguarded edge segment\(s\) on an elevated walkable surface, 15.72 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 17

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 11.88 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.43,6.39,27.59]`
- Targets: `{"nodeNames":["Object_95"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 11.88 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 18

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `5`
- Limit: `1 connected walkable component`
- Position (meters): `[0.1440102393571373,7.14579499588191,23.622777538761763]`
- Targets: `{"nodeNames":["Sketchfab_model","root","GLTF_SceneRootNode"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[0.14, 7.15, 23.62\] \(75.7 m²\) and \[0.17, 2.67, 28.04\] \(83.03 m²\), approximately 6.29 m apart
- Original finding index: 19

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2.75`
- Limit: `0.35`
- Position (meters): `[5.34,5.34,-22.27]`
- Targets: `{"nodeNames":["Cube_75","Object_153","Sketchfab_model"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 20

### [WARN] `L4_FALL_TRAP`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `5`
- Limit: `0.35`
- Position (meters): `[-3.28,6.9399999999999995,-7.41]`
- Targets: `{"nodeNames":["Sketchfab_model","root","GLTF_SceneRootNode"]}`
- Finding:
> A drop leads to a lower walkable area without a return route.
- Suggested fix:
> Add a return route or guard the drop; mark an intended lower area as a zone.
- Original finding index: 21
