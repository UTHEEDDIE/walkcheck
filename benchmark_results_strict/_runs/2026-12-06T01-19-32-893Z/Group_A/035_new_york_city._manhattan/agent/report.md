# Walkcheck repair report

- Verdict: REJECT
- Source: `new_york_city._manhattan.glb`
- Source SHA-256: `fe2290e3065713975554395ba39c9a9ab61875703e82f87851c7501da63a3c68`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 336574
- Draw calls: 15
- Estimated VRAM (MiB): 53.03
- Walkable area (%): 62.94
- Floor openings: 0
- Navigation mesh polygons: 23
- Largest texture (px): 4096
- Scene bounds size (m): `[8.07,2.29,11.93]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 62.94
- Navigation mesh polygons: 23
- Input triangles: 336574

## Findings (15)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `336574`
- Limit: `150000`
- Targets: `{"nodeNames":["Object_7","Object_13","Object_11","Object_8","Object_5"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_7 \(24,843 tris\), Object\_13 \(24,327 tris\), Object\_11 \(24,286 tris\), Object\_8 \(24,268 tris\), Object\_5 \(24,267 tris\).
- Original finding index: 0

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `53.026`
- Limit: `48`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB"],"nodeNames":["Object_7","Object_13","Object_11","Object_8","Object_5"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 1

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 2

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-1.6626`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 1.6626 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+1.6626 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 3

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[0.01867310523986802,-1.0293006817499795,-3.0240688514709473]`
- Targets: `{"nodeNames":["Sketchfab_model","ny_clean_up2.obj.cleaner.materialmerger.gles","Object_2"]}`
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
- Measured: `0.24`
- Limit: `0.9`
- Position (meters): `[0.41867310523986845,-1.0626340150833127,-2.1640688514709474]`
- Targets: `{"nodeNames":["Sketchfab_model","ny_clean_up2.obj.cleaner.materialmerger.gles","Object_2"]}`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 7

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `10.57`
- Limit: `12`
- Position (meters): `[-1.8427597951930317,-0.9386441160934137,-3.634397855799951]`
- Finding:
> The total agent-valid navmesh area is only 10.57 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 8

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `659.7148`
- Limit: `10`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_5","Object_6","Object_7","Object_8","Object_9","Object_10","Object_11","Object_12"],"materialNames":["BuildingMat-00360"]}`
- Finding:
> Double-sided surfaces total 659.7148 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 2.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0.41,-0.72,2.46]`
- Targets: `{"nodeNames":["Object_15"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 2.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 1.68 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[0,-0.62,3.06]`
- Targets: `{"nodeNames":["Object_13"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 1.68 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 0.6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.05,-0.75,3.92]`
- Targets: `{"nodeNames":["Object_13"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 0.6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 0.6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-3.41,-0.55,3.94]`
- Targets: `{"nodeNames":["Object_12"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 0.6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 13

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `1 connected walkable component`
- Position (meters): `[-1.8427597951930317,-0.9386441160934137,-3.634397855799951]`
- Targets: `{"nodeNames":["Sketchfab_model","ny_clean_up2.obj.cleaner.materialmerger.gles","Object_2"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-1.84, -0.94, -3.63\] \(6.65 m²\) and \[1.91, -0.99, 3.64\] \(3.13 m²\), approximately 8.19 m apart
- Original finding index: 14
