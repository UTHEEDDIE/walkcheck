# Walkcheck repair report

- Verdict: REJECT
- Source: `modern_apartment_interior.glb`
- Source SHA-256: `56bb3c5bd59fa521fb220cd215259988ed29cbdc80932d59c75165991b0f45d3`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 59920
- Draw calls: 45
- Estimated VRAM (MiB): 11.06
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 1024
- Scene bounds size (m): `[7349.09,1873.95,5739.93]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 0
- Navigation mesh polygons: 0
- Input triangles: 59920

## Findings (10)

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `7349.0889`
- Limit: `50`
- Targets: `{"nodeNames":["Material2","Material2","Material3","Material3","Material4"],"nodeBounds":[{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-11734.53,23.41,-7343.73],"max":[-4385.45,1577.44,-1606.04],"position":[-8059.99,800.42,-4474.88],"size":[7349.09,1554.04,5737.68]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-11734.53,23.43,-7343.73],"max":[-4385.45,1897.36,-1603.79],"position":[-8059.99,960.4,-4473.76],"size":[7349.09,1873.92,5739.93]},{"name":"Material3","path":"Sketchfab_model/Collada visual scene group/Material3","min":[-11734.53,24.21,-4942.38],"max":[-4385.45,1575.42,-1606.04],"position":[-8059.99,799.82,-3274.21],"size":[7349.09,1551.21,3336.34]},{"name":"Material3","path":"Sketchfab_model/Collada visual scene group/Material3","min":[-11734.53,71.9,-1617.07],"max":[-4385.45,685.1,-1617.07],"position":[-8059.99,378.5,-1617.07],"size":[7349.09,613.2,0]},{"name":"Material4","path":"Sketchfab_model/Collada visual scene group/Material4","min":[-11734.53,23.41,-7343.73],"max":[-4385.45,1897.36,-1603.79],"position":[-8059.99,960.38,-4473.76],"size":[7349.09,1873.95,5739.93]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: Material2 \(7349.09 m, bbox \[-11734.53, 23.41, -7343.73\]–\[-4385.45, 1577.44, -1606.04\]\), Material2 \(7349.09 m, bbox \[-11734.53, 23.43, -7343.73\]–\[-4385.45, 1897.36, -1603.79\]\), Material3 \(7349.09 m, bbox \[-11734.53, 24.21, -4942.38\]–\[-4385.45, 1575.42, -1606.04\]\), Material3 \(7349.09 m, bbox \[-11734.53, 71.9, -1617.07\]–\[-4385.45, 685.1, -1617.07\]\), Material4 \(7349.09 m, bbox \[-11734.53, 23.41, -7343.73\]–\[-4385.45, 1897.36, -1603.79\]\).
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `1873.9525`
- Limit: `30`
- Targets: `{"nodeNames":["Material4","Material2","Material3","Material3","Material2"],"nodeBounds":[{"name":"Material4","path":"Sketchfab_model/Collada visual scene group/Material4","min":[-11734.53,23.41,-7343.73],"max":[-4385.45,1897.36,-1603.79],"position":[-8059.99,960.38,-4473.76],"size":[7349.09,1873.95,5739.93]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-11734.53,23.43,-7343.73],"max":[-4385.45,1897.36,-1603.79],"position":[-8059.99,960.4,-4473.76],"size":[7349.09,1873.92,5739.93]},{"name":"Material3","path":"Sketchfab_model/Collada visual scene group/Material3","min":[-11734.53,24.21,-2659.64],"max":[-4385.45,1897.36,-1603.79],"position":[-8059.99,960.79,-2131.72],"size":[7349.09,1873.15,1055.85]},{"name":"Material3","path":"Sketchfab_model/Collada visual scene group/Material3","min":[-9963.12,23.43,-2961.98],"max":[-9930.3,1667.53,-1744.33],"position":[-9946.71,845.48,-2353.15],"size":[32.81,1644.09,1217.65]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-11734.53,23.41,-7343.73],"max":[-4385.45,1577.44,-1606.04],"position":[-8059.99,800.42,-4474.88],"size":[7349.09,1554.04,5737.68]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: Material4 \(1873.95 m, bbox \[-11734.53, 23.41, -7343.73\]–\[-4385.45, 1897.36, -1603.79\]\), Material2 \(1873.92 m, bbox \[-11734.53, 23.43, -7343.73\]–\[-4385.45, 1897.36, -1603.79\]\), Material3 \(1873.15 m, bbox \[-11734.53, 24.21, -2659.64\]–\[-4385.45, 1897.36, -1603.79\]\), Material3 \(1644.09 m, bbox \[-9963.12, 23.43, -2961.98\]–\[-9930.3, 1667.53, -1744.33\]\), Material2 \(1554.04 m, bbox \[-11734.53, 23.41, -7343.73\]–\[-4385.45, 1577.44, -1606.04\]\).
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `5739.932`
- Limit: `50`
- Targets: `{"nodeNames":["Material4","Material2","Material2","Material3","Material3"],"nodeBounds":[{"name":"Material4","path":"Sketchfab_model/Collada visual scene group/Material4","min":[-11734.53,23.41,-7343.73],"max":[-4385.45,1897.36,-1603.79],"position":[-8059.99,960.38,-4473.76],"size":[7349.09,1873.95,5739.93]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-11734.53,23.43,-7343.73],"max":[-4385.45,1897.36,-1603.79],"position":[-8059.99,960.4,-4473.76],"size":[7349.09,1873.92,5739.93]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-11734.53,23.41,-7343.73],"max":[-4385.45,1577.44,-1606.04],"position":[-8059.99,800.42,-4474.88],"size":[7349.09,1554.04,5737.68]},{"name":"Material3","path":"Sketchfab_model/Collada visual scene group/Material3","min":[-9910.28,86.72,-7343.73],"max":[-5237.83,1577.44,-2717.33],"position":[-7574.06,832.08,-5030.53],"size":[4672.46,1490.72,4626.4]},{"name":"Material3","path":"Sketchfab_model/Collada visual scene group/Material3","min":[-9910.28,86.72,-7343.73],"max":[-5237.83,1577.44,-2842.29],"position":[-7574.06,832.08,-5093.01],"size":[4672.46,1490.72,4501.43]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: Material4 \(5739.93 m, bbox \[-11734.53, 23.41, -7343.73\]–\[-4385.45, 1897.36, -1603.79\]\), Material2 \(5739.93 m, bbox \[-11734.53, 23.43, -7343.73\]–\[-4385.45, 1897.36, -1603.79\]\), Material2 \(5737.68 m, bbox \[-11734.53, 23.41, -7343.73\]–\[-4385.45, 1577.44, -1606.04\]\), Material3 \(4626.4 m, bbox \[-9910.28, 86.72, -7343.73\]–\[-5237.83, 1577.44, -2717.33\]\), Material3 \(4501.43 m, bbox \[-9910.28, 86.72, -7343.73\]–\[-5237.83, 1577.44, -2842.29\]\).
- Original finding index: 2

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `23.4055`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 23.4055 m above Y = 0.
- Suggested fix:
> Suggested root offset: translate root by -23.4055 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 3

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `39 node(s); 117849497.35 / 118055367.72 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[-8059.99,800.42,-4474.88]`
- Targets: `{"nodeNames":["Material2","Material3","Material2","Material3","Material3","Material3","Material3","Material3","Material3","Material3"],"materialNames":["material_1","auto_16","auto_25","auto_24","auto_5","auto_23","auto_39","auto_28","auto_43","auto_33"]}`
- Finding:
> Found 39 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side. Affected nodes \(up to 5\): Material2: 99.81% exposed \(47738522.87 / 47830300.44 m²\), node center \[-8059.99, 800.42, -4474.88\], sample points \[-7117.14, 575.03, -6557.52\], \[-6865.61, 575.03, -5815.94\], \[-8734.5, 1079.57, -5817.94\], \[-7455.74, 1297.48, -5771.32\], \[-9527.56, 518.26, -2891.83\]; Material3: 100% exposed \(22703159.73 / 22703159.73 m²\), node center \[-7574.06, 832.08, -5030.53\], sample points \[-9910.28, 1099.31, -4071.55\], \[-9910.28, 575.03, -4921.44\], \[-5237.83, 1099.31, -3527.72\], \[-5237.83, 621.19, -4128.35\], \[-6449.77, 555.82, -2990.89\]; Material2: 99.51% exposed \(11142006.9 / 11197383.42 m²\), node center \[-8059.99, 960.4, -4473.76\], sample points \[-11734.53, 1272.98, -1982.33\], \[-11734.53, 648.59, -2334.28\], \[-6396.31, 892.92, -5941.99\], \[-6616.88, 393.49, -5647.99\], \[-5705.58, 1188.92, -5624.29\]; Material3: 99.48% exposed \(5913353.42 / 5944041.17 m²\), node center \[-9726.11, 739.68, -4300.79\], sample points \[-9803.01, 774.47, -4435.36\], \[-9562.08, 1107.32, -4163.59\], \[-9562.08, 740.22, -5127.04\], \[-9562.08, 740.22, -3474.54\], \[-9562.08, 854.77, -3671.66\]; Material3: 100% exposed \(4506436.73 / 4506436.73 m²\), node center \[-8059.99, 378.5, -1617.07\], sample points \[-11428.32, 276.3, -1617.07\], \[-11122.11, 480.7, -1617.07\], \[-8366.2, 480.7, -1617.07\], \[-6835.14, 276.3, -1617.07\], \[-7753.78, 276.3, -1617.07\].
- Original finding index: 4

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1874853398`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 5

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1874853398`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 6

### [WARN] `L1_UV_OUT_OF_RANGE`

- Layer: `L1`
- Agent: `—`
- Measured: `2`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Material2","Material3"],"materialNames":["material_1","auto","auto_5","auto_9","auto_10","auto_12","auto_25","auto_30","auto_37","auto_41"]}`
- Finding:
> UV coordinates leave \[0,1\] on a CLAMP\_TO\_EDGE texture, or contain an exporter anomaly \(\|u\| or \|v\| &gt; 100\).
- Suggested fix:
> Set wrapS/wrapT to REPEAT for tiling materials, keep UVs inside \[0,1\] for CLAMP\_TO\_EDGE textures, and repair corrupted UV exports.
- Original finding index: 7

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Material3"],"materialNames":["auto_10","auto_40"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 8

### [WARN] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `7349.0889`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 9
