# Walkcheck repair report

- Verdict: REJECT
- Source: `city_scene_tokyo.glb`
- Source SHA-256: `daf0f4ac56d76e8dcda73d8d271483d8429c2570ee2798d28360a171fe7ea79c`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 53071
- Draw calls: 85
- Estimated VRAM (MiB): 39.96
- Walkable area (%): 18.59
- Floor openings: 0
- Navigation mesh polygons: 199
- Largest texture (px): 2048
- Scene bounds size (m): `[21.38,12.23,22.48]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 18.59
- Navigation mesh polygons: 199
- Input triangles: 53071

## Findings (16)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `85`
- Limit: `80`
- Targets: `{"nodeNames":["Object_10","Object_11","Object_12","Object_13","Object_14"],"materialNames":["BambooFence_tex","ElectricityPole_tex","Hedge_Leaves_tex","01___Default","Airco_tex","Alley_plants","AlleyNet_Fence","AlleyNet_Long_Tileable","AlleyNet_Top_Net","Bakery_Long"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_10 \(1 primitives\), Object\_11 \(1 primitives\), Object\_12 \(1 primitives\), Object\_13 \(1 primitives\), Object\_14 \(1 primitives\). Top materials by primitive count: BambooFence\_tex \(4\), ElectricityPole\_tex \(3\), Hedge\_Leaves\_tex \(3\), 01\_\_\_Default \(1\), Airco\_tex \(1\). Merge enough groups to save at least 5 draw calls.
- Original finding index: 0

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-1.7168`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 1.7168 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+1.7168 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 1

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[17.793331535958394,2.4831632751208716,-6.8872275438846735]`
- Targets: `{"nodeNames":["Sketchfab_model","WIP City Scene Tokyo.obj.cleaner.gles","Object_2"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 2

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 3

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 4

### [ERROR] `L4_BOTTLENECK`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.18`
- Limit: `0.9`
- Position (meters): `[15.863331535958395,2.4831632751208716,-4.017227543884673]`
- Targets: `{"nodeNames":["Sketchfab_model","WIP City Scene Tokyo.obj.cleaner.gles","Object_2"]}`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 5

### [WARN] `L1_UV_OUT_OF_RANGE`

- Layer: `L1`
- Agent: `—`
- Measured: `7`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Object_42","Object_55","Object_67","Object_72","Object_75","Object_76","Object_82"],"materialNames":["Hotel_Roofs","PlantStore_Long_Tileable2","Railroad_bricks","Scene_Dirt","Scene_RoofTiles","Scene_TileableWood","Tree1_trunk"]}`
- Finding:
> UV coordinates leave \[0,1\] on a CLAMP\_TO\_EDGE texture, or contain an exporter anomaly \(\|u\| or \|v\| &gt; 100\).
- Suggested fix:
> Set wrapS/wrapT to REPEAT for tiling materials, keep UVs inside \[0,1\] for CLAMP\_TO\_EDGE textures, and repair corrupted UV exports.
- Original finding index: 6

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `6`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Object_6","Object_48","Object_50","Object_52","Object_66","Object_83"],"materialNames":["PlantStore_Leaves","Plant1_leaves","Plant3_leaves","PlantFlower2_leaves","Railroad_ElPole","Tree2_Tex"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 7

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `3469.6889`
- Limit: `10`
- Targets: `{"nodeNames":["Object_2","Object_4","Object_5","Object_6","Object_8","Object_9","Object_10","Object_11","Object_13","Object_14"],"materialNames":["Alley_plants","PlantStore_Decals","PlantStore_Ivy","PlantStore_Leaves","Railroad_Ballast","Railroad_Track","Scene_Checkered","Scene_Pebbles","Tree1_leaves","01___Default"]}`
- Finding:
> Double-sided surfaces total 3469.6889 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 8

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 36.96 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[16.3,2.44,-1.32]`
- Targets: `{"nodeNames":["Object_30"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 36.96 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 26.88 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[10.75,0.09,4.91]`
- Targets: `{"nodeNames":["Object_52"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 26.88 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 16.56 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.85,0.25,-8.18]`
- Targets: `{"nodeNames":["Object_6"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 16.56 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 16.32 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.94,0.09,7.67]`
- Targets: `{"nodeNames":["Object_35"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 16.32 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 15.72 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[11.73,9.34,-7.31]`
- Targets: `{"nodeNames":["Object_31"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 15.72 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 13

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `27`
- Limit: `1 connected walkable component`
- Position (meters): `[14.47940175113393,4.371555121100486,3.8415153779726317]`
- Targets: `{"nodeNames":["Sketchfab_model","WIP City Scene Tokyo.obj.cleaner.gles","Object_2"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[14.48, 4.37, 3.84\] \(6.36 m²\) and \[12.66, 2.88, 3.93\] \(3.25 m²\), approximately 2.35 m apart
- Original finding index: 14

### [WARN] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `18.59`
- Limit: `20`
- Position (meters): `[17.713764848261235,2.488643821913722,1.2091033078503408]`
- Finding:
> The main connected component is less than 20% of the agent-valid navigation-mesh area.
- Suggested fix:
> The percentage is connected navmesh area divided by total agent-valid navmesh area. Compare rawHorizontalAreaM2 and navmeshAreaM2 separately; check slope, clearance, voxel resolution, and disconnected floor sections.
- Original finding index: 15
