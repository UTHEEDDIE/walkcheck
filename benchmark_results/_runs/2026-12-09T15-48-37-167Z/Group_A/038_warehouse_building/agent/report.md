# Walkcheck repair report

- Verdict: REJECT
- Source: `warehouse_building.glb`
- Source SHA-256: `9677cf9803e919027e78b8c976ad000760bd937ea76e45c31ef4ba53299816a4`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 89406
- Draw calls: 16
- Estimated VRAM (MiB): 124.46
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 2048
- Scene bounds size (m): `[559.19,202.69,264.31]`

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
- Input triangles: 89406

## Findings (8)

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `559.1875`
- Limit: `120`
- Targets: `{"nodeNames":["Material2","Material2","Material2","Material2","Material2"],"nodeBounds":[{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-284.3,-5,-113.63],"max":[273.7,197.69,149.5],"position":[-5.3,96.34,17.94],"size":[558,202.69,263.13]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-279.3,0,-108.63],"max":[268.7,192.69,149.5],"position":[-5.3,96.34,20.44],"size":[548,192.69,258.13]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-279.3,0,-109.5],"max":[268.7,0,149.5],"position":[-5.3,0,20],"size":[548,0,259]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-279.3,175.6,-108.63],"max":[268.7,192.69,149.5],"position":[-5.3,184.14,20.44],"size":[548,17.09,258.13]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-211.53,0,-108.63],"max":[268.14,175.1,110.88],"position":[28.3,87.55,1.13],"size":[479.67,175.1,219.51]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: Material2 \(558 m, bbox \[-284.3, -5, -113.63\]–\[273.7, 197.69, 149.5\]\), Material2 \(548 m, bbox \[-279.3, 0, -108.63\]–\[268.7, 192.69, 149.5\]\), Material2 \(548 m, bbox \[-279.3, 0, -109.5\]–\[268.7, 0, 149.5\]\), Material2 \(548 m, bbox \[-279.3, 175.6, -108.63\]–\[268.7, 192.69, 149.5\]\), Material2 \(479.67 m, bbox \[-211.53, 0, -108.63\]–\[268.14, 175.1, 110.88\]\).
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `202.6875`
- Limit: `80`
- Targets: `{"nodeNames":["Material2","Material2","Material2","Material3","Material2"],"nodeBounds":[{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-284.3,-5,-113.63],"max":[273.7,197.69,149.5],"position":[-5.3,96.34,17.94],"size":[558,202.69,263.13]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-279.3,0,-108.63],"max":[268.7,192.69,149.5],"position":[-5.3,96.34,20.44],"size":[548,192.69,258.13]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-211.53,0,-108.63],"max":[268.14,175.1,110.88],"position":[28.3,87.55,1.13],"size":[479.67,175.1,219.51]},{"name":"Material3","path":"Sketchfab_model/Collada visual scene group/Material3","min":[-210.91,5.87,-106.67],"max":[262.78,175.09,89.46],"position":[25.94,90.48,-8.61],"size":[473.68,169.22,196.12]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-141.41,18.57,-114.81],"max":[274.89,174.81,89.27],"position":[66.74,96.69,-12.77],"size":[416.3,156.24,204.08]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: Material2 \(202.69 m, bbox \[-284.3, -5, -113.63\]–\[273.7, 197.69, 149.5\]\), Material2 \(192.69 m, bbox \[-279.3, 0, -108.63\]–\[268.7, 192.69, 149.5\]\), Material2 \(175.1 m, bbox \[-211.53, 0, -108.63\]–\[268.14, 175.1, 110.88\]\), Material3 \(169.22 m, bbox \[-210.91, 5.87, -106.67\]–\[262.78, 175.09, 89.46\]\), Material2 \(156.24 m, bbox \[-141.41, 18.57, -114.81\]–\[274.89, 174.81, 89.27\]\).
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `264.3125`
- Limit: `120`
- Targets: `{"nodeNames":["Material2","Material2","Material2","Material2","Material2"],"nodeBounds":[{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-284.3,-5,-113.63],"max":[273.7,197.69,149.5],"position":[-5.3,96.34,17.94],"size":[558,202.69,263.13]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-279.3,0,-109.5],"max":[268.7,0,149.5],"position":[-5.3,0,20],"size":[548,0,259]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-279.3,0,-108.63],"max":[268.7,192.69,149.5],"position":[-5.3,96.34,20.44],"size":[548,192.69,258.13]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-279.3,175.6,-108.63],"max":[268.7,192.69,149.5],"position":[-5.3,184.14,20.44],"size":[548,17.09,258.13]},{"name":"Material2","path":"Sketchfab_model/Collada visual scene group/Material2","min":[-211.53,0,-108.63],"max":[268.14,175.1,110.88],"position":[28.3,87.55,1.13],"size":[479.67,175.1,219.51]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: Material2 \(263.13 m, bbox \[-284.3, -5, -113.63\]–\[273.7, 197.69, 149.5\]\), Material2 \(259 m, bbox \[-279.3, 0, -109.5\]–\[268.7, 0, 149.5\]\), Material2 \(258.13 m, bbox \[-279.3, 0, -108.63\]–\[268.7, 192.69, 149.5\]\), Material2 \(258.13 m, bbox \[-279.3, 175.6, -108.63\]–\[268.7, 192.69, 149.5\]\), Material2 \(219.51 m, bbox \[-211.53, 0, -108.63\]–\[268.14, 175.1, 110.88\]\).
- Original finding index: 2

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-5`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 5 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+5 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 3

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `13 node(s); 967268.78 / 991850.48 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[-5.3,96.34,17.94]`
- Targets: `{"nodeNames":["Material2","Material2","Material2","Material2","Material2","Material2","Material2","Material2","Material2","Material2"],"materialNames":["Blackout","Wall","Metal21-basecolor","Ceiling","Wood05-basecolor","Metal","window","material_12","material_0","material"]}`
- Finding:
> Found 13 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side. Affected nodes \(up to 5\): Material2: 100% exposed \(420350.77 / 420350.77 m²\), node center \[-5.3, 96.34, 17.94\], sample points \[-162.48, 69.4, -113.63\], \[-162.48, 69.4, -113.63\], \[-284.3, 130.13, 61.79\], \[-284.3, 62.56, -25.92\], \[-284.3, 62.56, -25.92\]; Material2: 100% exposed \(273883.19 / 273883.19 m²\), node center \[-5.3, 96.34, 20.44\], sample points \[-199.69, 86.2, -108.63\], \[-199.69, 86.2, -108.63\], \[23.52, 157.79, -108.63\], \[23.52, 157.79, -108.63\], \[221.17, 63.7, -108.63\]; Material2: 92.01% exposed \(120271.18 / 130712.67 m²\), node center \[28.3, 87.55, 1.13\], sample points \[-103.54, 96, -106.45\], \[262.56, 96, -103.1\], \[-207.34, 96, -106.45\], \[153.06, 48, -102.45\], \[-205.69, 96, -44.95\]; Material2: 100% exposed \(80850.88 / 80850.88 m²\), node center \[-5.3, 184.14, 20.44\], sample points \[258.14, 186.99, 63.46\], \[258.14, 181.29, -22.59\], \[258.14, 181.29, -22.59\], \[258.14, 186.99, 63.46\], \[134.34, 181.29, 63.46\]; Material2: 61% exposed \(22115.96 / 36256.16 m²\), node center \[25.94, 74.03, -76.31\], sample points \[-17.35, 110.43, -107.13\], \[-23.46, 101.75, -107.13\], \[-118.97, 6.5, -64.8\], \[-137.61, 6.25, -64.8\], \[-197.94, 141.56, -64.8\].
- Original finding index: 4

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1644048`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 5

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1644048`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 6

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Material2"],"materialNames":["window"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 7
