# Walkcheck repair report

- Verdict: REJECT
- Source: `pack_-_low_poly_-_15_building.glb`
- Source SHA-256: `9c369adbd8d227dd606126fd54cc676253a8eb2f73ad28df4cd9bfad34bcd183`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 85313
- Draw calls: 12
- Estimated VRAM (MiB): 21.83
- Walkable area (%): 7.89
- Floor openings: 0
- Navigation mesh polygons: 1856
- Largest texture (px): 2048
- Scene bounds size (m): `[99,20.5,112]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 7.89
- Navigation mesh polygons: 1856
- Input triangles: 85313

## Findings (11)

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `99`
- Limit: `50`
- Targets: `{"nodeNames":["Object_4","Object_3","Object_13"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `112`
- Limit: `50`
- Targets: `{"nodeNames":["Object_4","Object_13","Object_3"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `6 node(s); 12324.77 / 13490.14 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[10.77,10.25,-9.73]`
- Targets: `{"nodeNames":["Object_13","Object_11","Object_3","Object_4","Object_5","Object_7"],"materialNames":["SU_WALL_03","SU_WALL_01","SU_COLOR","SU_GROUND_02"]}`
- Finding:
> Found 6 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Object\_13: 96.5% exposed \(6471.98 / 6706.44 m²\), node center \[10.77, 10.25, -9.73\], sample points \[57, 2.67, -28.67\], \[1, 5.33, -52\], \[57, 6.67, -15.33\], \[57, 5.33, -12.67\], \[28, 13, -64\]; Object\_11: 97.89% exposed \(3777.88 / 3859.23 m²\), node center \[-3.5, 6.57, 1\], sample points \[24.95, 6.67, 23.99\], \[11, 1.33, 24.67\], \[-13, 5.33, -3\], \[-25, 9.33, 12\], \[-13, 9.33, 12\]; Object\_3: 72.93% exposed \(974.36 / 1335.96 m²\), node center \[10.94, 10.13, -9.98\], sample points \[3.16, 0.79, -7.15\], \[7.26, 1.6, -2.17\], \[12.74, 1.6, -9.83\], \[10.17, 2.25, -0.26\], \[-34.07, 6.84, -3.66\]; Object\_4: 69.53% exposed \(900.04 / 1294.52 m²\), node center \[9.5, 9.63, -10\], sample points \[-17.48, 1.82, -48.37\], \[19.42, 6.38, -48.26\], \[17.21, 6.25, 22.16\], \[29.82, 5.53, -44.26\], \[50.82, 9.53, 23.74\]; Object\_5: 69.36% exposed \(199.74 / 287.96 m²\), node center \[-3.53, 6.99, -0.55\], sample points \[-23.17, 2.34, -23.26\], \[-22.41, 7.97, -38.18\], \[-8.81, 7.97, -32.74\], \[-15.17, 6.25, -36.74\], \[-15.17, 2.25, -36.74\].
- Original finding index: 2

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `770550`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 3

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-2.8400000000000034,4.833333214811343,-32.56]`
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
- Position (meters): `[-9.880000000000003,4.399999881478008,-22.92]`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 7

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `672.9811`
- Limit: `10`
- Targets: `{"nodeNames":["Object_10"],"materialNames":["SU_ROOF_05"]}`
- Finding:
> Double-sided surfaces total 672.9811 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 8

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `54`
- Limit: `1 connected walkable component`
- Position (meters): `[4.2747287844430675,6.065849992566218,26.267066309352025]`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[4.27, 6.07, 26.27\] \(104.78 m²\) and \[1.63, 4.6, 29.76\] \(0.89 m²\), approximately 4.62 m apart
- Original finding index: 9

### [WARN] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `7.89`
- Limit: `20`
- Position (meters): `[-16.886771910617583,8.797776236453151,-29.32584700201364]`
- Finding:
> The main connected component is less than 20% of the agent-valid navigation-mesh area.
- Suggested fix:
> The percentage is connected navmesh area divided by total agent-valid navmesh area. Compare rawHorizontalAreaM2 and navmeshAreaM2 separately; check slope, clearance, voxel resolution, and disconnected floor sections.
- Original finding index: 10
