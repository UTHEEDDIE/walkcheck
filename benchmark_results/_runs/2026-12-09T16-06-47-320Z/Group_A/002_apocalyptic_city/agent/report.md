# Walkcheck repair report

- Verdict: REJECT
- Source: `apocalyptic_city.glb`
- Source SHA-256: `b08daa17d2e4ea9e153adf496b63f2f7ffb94a97036799393d9eddb3f68fe6f1`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 23115
- Draw calls: 27
- Estimated VRAM (MiB): 85.53
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 4096
- Scene bounds size (m): `[7508.53,3767.2,4792.65]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 0
- Navigation mesh polygons: 0
- Input triangles: 23115

## Findings (8)

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 2 [texture 1] 4096x4096 85.12 MiB","Texture 11 [texture 10] 2048x2048 21.28 MiB","Texture 12 [texture 11] 2048x2048 21.28 MiB","Texture 18 [texture 17] 2048x2048 21.28 MiB","Texture 19 [texture 18] 2048x2048 21.28 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit. Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\): - Texture 2 \[texture 1\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective - Texture 11 \[texture 10\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 12 \[texture 11\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 18 \[texture 17\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective - Texture 19 \[texture 18\], 2048×2048: 21.28 MiB raw RGBA8; about 5.32 MiB effective
- Original finding index: 0

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `7508.53`
- Limit: `120`
- Targets: `{"nodeNames":["Object_13","Object_20","Object_5","Object_21","Object_17"],"nodeBounds":[{"name":"Object_13","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_13","min":[-3405.84,-68.2,-4230.37],"max":[4102.69,3699.01,562.27],"position":[348.43,1815.4,-1834.05],"size":[7508.53,3767.2,4792.65]},{"name":"Object_20","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_20","min":[-457.6,-11,-1152.93],"max":[1705.48,4.97,352.85],"position":[623.94,-3.01,-400.04],"size":[2163.08,15.97,1505.79]},{"name":"Object_5","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_5","min":[-76.48,-10.79,-419.84],"max":[1100.35,478.66,88.45],"position":[511.93,233.93,-165.7],"size":[1176.82,489.45,508.3]},{"name":"Object_21","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_21","min":[-314.2,2.09,-721.94],"max":[638.08,68.06,-66.19],"position":[161.94,35.08,-394.06],"size":[952.27,65.97,655.75]},{"name":"Object_17","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_17","min":[-149.1,-1.15,-1144.92],"max":[655.69,260.54,-929.35],"position":[253.29,129.69,-1037.14],"size":[804.79,261.7,215.58]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: Object\_13 \(7508.53 m, bbox \[-3405.84, -68.2, -4230.37\]–\[4102.69, 3699.01, 562.27\]\), Object\_20 \(2163.08 m, bbox \[-457.6, -11, -1152.93\]–\[1705.48, 4.97, 352.85\]\), Object\_5 \(1176.82 m, bbox \[-76.48, -10.79, -419.84\]–\[1100.35, 478.66, 88.45\]\), Object\_21 \(952.27 m, bbox \[-314.2, 2.09, -721.94\]–\[638.08, 68.06, -66.19\]\), Object\_17 \(804.79 m, bbox \[-149.1, -1.15, -1144.92\]–\[655.69, 260.54, -929.35\]\).
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `3767.2028`
- Limit: `80`
- Targets: `{"nodeNames":["Object_13","Object_16","Object_27","Object_5","Object_12"],"nodeBounds":[{"name":"Object_13","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_13","min":[-3405.84,-68.2,-4230.37],"max":[4102.69,3699.01,562.27],"position":[348.43,1815.4,-1834.05],"size":[7508.53,3767.2,4792.65]},{"name":"Object_16","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_16","min":[1020.01,16.29,-1484.8],"max":[1508.17,773.26,-813.47],"position":[1264.09,394.78,-1149.13],"size":[488.16,756.97,671.33]},{"name":"Object_27","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_27","min":[1084.91,3.63,-469.01],"max":[1564.27,704.04,-233.72],"position":[1324.59,353.83,-351.37],"size":[479.36,700.41,235.29]},{"name":"Object_5","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_5","min":[-76.48,-10.79,-419.84],"max":[1100.35,478.66,88.45],"position":[511.93,233.93,-165.7],"size":[1176.82,489.45,508.3]},{"name":"Object_12","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_12","min":[655.45,-23.85,-1244.72],"max":[1150.53,364.26,-586.73],"position":[902.99,170.2,-915.72],"size":[495.07,388.11,657.99]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: Object\_13 \(3767.2 m, bbox \[-3405.84, -68.2, -4230.37\]–\[4102.69, 3699.01, 562.27\]\), Object\_16 \(756.97 m, bbox \[1020.01, 16.29, -1484.8\]–\[1508.17, 773.26, -813.47\]\), Object\_27 \(700.41 m, bbox \[1084.91, 3.63, -469.01\]–\[1564.27, 704.04, -233.72\]\), Object\_5 \(489.45 m, bbox \[-76.48, -10.79, -419.84\]–\[1100.35, 478.66, 88.45\]\), Object\_12 \(388.11 m, bbox \[655.45, -23.85, -1244.72\]–\[1150.53, 364.26, -586.73\]\).
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `4792.6465`
- Limit: `120`
- Targets: `{"nodeNames":["Object_13","Object_20","Object_19","Object_16","Object_12"],"nodeBounds":[{"name":"Object_13","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_13","min":[-3405.84,-68.2,-4230.37],"max":[4102.69,3699.01,562.27],"position":[348.43,1815.4,-1834.05],"size":[7508.53,3767.2,4792.65]},{"name":"Object_20","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_20","min":[-457.6,-11,-1152.93],"max":[1705.48,4.97,352.85],"position":[623.94,-3.01,-400.04],"size":[2163.08,15.97,1505.79]},{"name":"Object_19","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_19","min":[-158.36,-17.58,-544.65],"max":[566.53,19.94,210.27],"position":[204.09,1.18,-167.19],"size":[724.9,37.52,754.92]},{"name":"Object_16","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_16","min":[1020.01,16.29,-1484.8],"max":[1508.17,773.26,-813.47],"position":[1264.09,394.78,-1149.13],"size":[488.16,756.97,671.33]},{"name":"Object_12","path":"Sketchfab_model/Apocalyptic City.obj.cleaner/Object_12","min":[655.45,-23.85,-1244.72],"max":[1150.53,364.26,-586.73],"position":[902.99,170.2,-915.72],"size":[495.07,388.11,657.99]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: Object\_13 \(4792.65 m, bbox \[-3405.84, -68.2, -4230.37\]–\[4102.69, 3699.01, 562.27\]\), Object\_20 \(1505.79 m, bbox \[-457.6, -11, -1152.93\]–\[1705.48, 4.97, 352.85\]\), Object\_19 \(754.92 m, bbox \[-158.36, -17.58, -544.65\]–\[566.53, 19.94, 210.27\]\), Object\_16 \(671.33 m, bbox \[1020.01, 16.29, -1484.8\]–\[1508.17, 773.26, -813.47\]\), Object\_12 \(657.99 m, bbox \[655.45, -23.85, -1244.72\]–\[1150.53, 364.26, -586.73\]\).
- Original finding index: 3

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-68.1972`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 68.1972 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+68.1972 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 4

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `399863304`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 5

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `399863304`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 6

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `52211290.9915`
- Limit: `2`
- Targets: `{"nodeNames":["Object_13","Object_20","Object_16","Object_27","Object_12","Object_25","Object_17","Object_15","Object_10","Object_9"],"materialNames":["Material__1278","19___Defaultdff","13___Default","wire_225088199","Material__1277","vray_22___Defaultfff","14___Default","01___Defaultyyyy","19___Defaultdffeegggg","19___Defaultdffeegg"]}`
- Finding:
> Double-sided surfaces total 52211290.9915 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 7
