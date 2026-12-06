# Walkcheck repair report

- Verdict: WARN
- Source: `city_scene_tokyo.glb`
- Source SHA-256: `daf0f4ac56d76e8dcda73d8d271483d8429c2570ee2798d28360a171fe7ea79c`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 53071
- Draw calls: 85
- Estimated VRAM (MiB): 39.96
- Walkable area (%): 25.09
- Floor openings: 0
- Navigation mesh polygons: 44
- Largest texture (px): 2048
- Scene bounds size (m): `[21.38,12.23,22.48]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 25.09
- Navigation mesh polygons: 44
- Input triangles: 53071

## Findings (10)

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
- Original finding index: 0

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
- Original finding index: 1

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
- Original finding index: 2

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-1.7168`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 1.7168 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+1.7168 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 24.9 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[19.02,2.43,-0.4]`
- Targets: `{"nodeNames":["Object_30"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 24.9 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `3 edge(s); 18 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[5.8,-0.3,5.29]`
- Targets: `{"nodeNames":["Object_35"]}`
- Finding:
> Found 3 unguarded edge segment\(s\) on an elevated walkable surface, 18 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 17.1 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-1.18,0.14,7.78]`
- Targets: `{"nodeNames":["Object_35"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 17.1 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 14.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[10.11,2.43,-8.04]`
- Targets: `{"nodeNames":["Object_28"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 14.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 9.9 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[6.77,-0.48,9.79]`
- Targets: `{"nodeNames":["Object_47"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 9.9 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 8

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `15`
- Limit: `1 connected walkable component`
- Position (meters): `[4.213332647068271,2.21649683067618,-1.1472280994396116]`
- Targets: `{"nodeNames":["Sketchfab_model","WIP City Scene Tokyo.obj.cleaner.gles","Object_2"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[4.21, 2.22, -1.15\] \(0.9 m²\) and \[4.19, -0.22, -1.2\] \(0.76 m²\), approximately 2.43 m apart
- Original finding index: 9
