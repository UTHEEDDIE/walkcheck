# Walkcheck repair report

- Verdict: REJECT
- Source: `pack_-_low_poly_-_15_building.glb`
- Source SHA-256: `9c369adbd8d227dd606126fd54cc676253a8eb2f73ad28df4cd9bfad34bcd183`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 85313
- Draw calls: 12
- Estimated VRAM (MiB): 21.83
- Walkable area (%): 14.78
- Floor openings: 1
- Navigation mesh polygons: 139
- Largest texture (px): 2048
- Scene bounds size (m): `[99,20.5,112]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 14.78
- Navigation mesh polygons: 139
- Input triangles: 85313

## Findings (10)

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
- Original finding index: 0

### [ERROR] `L3_FLOOR_HOLE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `426.96`
- Limit: `0`
- Position (meters): `[47,0.05,-8.93]`
- Targets: `{"nodeNames":["Object_4","Object_5"]}`
- Finding:
> A support gap was found inside a horizontal walkable surface.
- Suggested fix:
> Close the floor opening or mark it as an intentional stair or drop area.
- Original finding index: 1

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
- Original finding index: 2

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 218.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[47,16.3,16.01]`
- Targets: `{"nodeNames":["Object_11"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 218.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 110.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[10.37,8.3,-56.86]`
- Targets: `{"nodeNames":["Object_3"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 110.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 73.2 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[47,20,-9]`
- Targets: `{"nodeNames":["Object_4"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 73.2 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 65.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[47,16,-31.05]`
- Targets: `{"nodeNames":["Object_4"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 65.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 61.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[53.93,8.5,38.13]`
- Targets: `{"nodeNames":["Object_13"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 61.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 7

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `22`
- Limit: `1 connected walkable component`
- Position (meters): `[1.5500000000000007,7.0999998814780065,28.199999999999992]`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[1.55, 7.1, 28.2\] \(2.34 m²\) and \[7.1, 3.85, 31.2\] \(2.88 m²\), approximately 7.1 m apart
- Original finding index: 8

### [WARN] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `14.78`
- Limit: `20`
- Position (meters): `[47.43508771929824,8.512572980893214,34.87280701754385]`
- Finding:
> The main connected component is less than 20% of the agent-valid navigation-mesh area.
- Suggested fix:
> The percentage is connected navmesh area divided by total agent-valid navmesh area. Compare rawHorizontalAreaM2 and navmeshAreaM2 separately; check slope, clearance, voxel resolution, and disconnected floor sections.
- Original finding index: 9
