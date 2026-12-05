# Walkcheck repair report

- Verdict: REJECT
- Source: `employee_set_-_office_furniture.glb`
- Source SHA-256: `1644c969a7143b6659bb81f6cea26e7aef966f2be7eb288907ea1f25f501cb66`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 858582
- Draw calls: 42
- Estimated VRAM (MiB): 44.79
- Walkable area (%): 38.89
- Floor openings: 0
- Navigation mesh polygons: 1220
- Largest texture (px): 2048
- Scene bounds size (m): `[63.55,39.21,105.33]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 38.89
- Navigation mesh polygons: 1220
- Input triangles: 858582

## Findings (10)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `858582`
- Limit: `150000`
- Targets: `{"nodeNames":["Object_2","Object_35","Object_12","Object_22","Object_15"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_2 \(114,414 tris\), Object\_35 \(107,632 tris\), Object\_12 \(80,642 tris\), Object\_22 \(62,396 tris\), Object\_15 \(61,285 tris\).
- Original finding index: 0

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `63.5516`
- Limit: `50`
- Targets: `{"nodeNames":["Object_36","Object_37","Object_38"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `39.21`
- Limit: `30`
- Targets: `{"nodeNames":["Object_2","Object_3","Object_17"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `105.3282`
- Limit: `50`
- Targets: `{"nodeNames":["Object_38","Object_31","Object_33"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 3

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `465340`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 4

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[16.684199295043943,26.49999999999999,-9.324100646972651]`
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

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `52852.9654`
- Limit: `10`
- Targets: `{"nodeNames":["Object_2","Object_3","Object_4","Object_5","Object_7","Object_8","Object_9","Object_10","Object_11","Object_12"],"materialNames":["wire_149149149","wire_007007007","wire_057008136","wire_088177027","wire_115115115","wire_153228184","wire_198225087","wire_012012012","wire_034034034","wire_073073073"]}`
- Finding:
> Double-sided surfaces total 52852.9654 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 8

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `50`
- Limit: `1 connected walkable component`
- Position (meters): `[-24.505026099648717,1.1999999999999909,-31.87910753309961]`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-24.51, 1.2, -31.88\] \(85.74 m²\) and \[-24.02, 1.6, -31.52\] \(0.98 m²\), approximately 0.72 m apart
- Original finding index: 9
