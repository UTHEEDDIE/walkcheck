# Walkcheck repair report

- Verdict: REJECT
- Source: `abandoned_warehouse.glb`
- Source SHA-256: `3a52ed20d55307409d422b69364fd43228177633d8d7b2847bfd581ed9f335bf`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 86568
- Draw calls: 14
- Estimated VRAM (MiB): 1.65
- Walkable area (%): 81.69
- Floor openings: 0
- Navigation mesh polygons: 113
- Largest texture (px): 0
- Scene bounds size (m): `[19,11.31,14]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 81.69
- Navigation mesh polygons: 113
- Input triangles: 86568

## Findings (8)

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-3.075`
- Limit: `0.25`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick","Abandoned_Warehouse_brick_light","Abandoned_Warehouse_brick_dark","Abandoned_Warehouse_mortar","Abandoned_Warehouse_stone"]}`
- Finding:
> The scene bottom is 3.075 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+3.075 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 0

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `3 node(s); 42.64 / 131.72 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[0,2.12,0]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_stone","Abandoned_Warehouse_wood","Abandoned_Warehouse_black"],"materialNames":["stone","wood","black"]}`
- Finding:
> Found 3 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Abandoned\_Warehouse\_stone: 91.43% exposed \(23.31 / 25.49 m²\), node center \[0, 2.12, 0\], sample points \[-9.5, -2.79, -6.33\], \[-9.5, -2.65, -6.67\], \[-9.17, -2.79, -7\], \[-9.17, -2.65, -6\], \[-8.83, -2.79, -6\]; Abandoned\_Warehouse\_wood: 12.04% exposed \(11.9 / 98.8 m²\), node center \[0.02, 2.75, 0.17\], sample points \[5.82, -1.82, 3.46\], \[6.18, -2.18, 3.46\], \[-6.28, -1.82, -2.54\], \[6.61, 8.18, -5.73\], \[6.59, 8.12, -5.67\]; Abandoned\_Warehouse\_black: 100% exposed \(7.43 / 7.43 m²\), node center \[0, 4.55, -0.15\], sample points \[-8.84, 5.27, -3.08\], \[-8.84, 5.43, -3.28\], \[-8.82, 5.27, -3.28\], \[-8.82, 5.43, -3.08\], \[-8.84, 3.67, 2.98\].
- Original finding index: 1

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `68 edge(s); 101.55 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-4.83,1.69,-3.26]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick"]}`
- Finding:
> Found 68 unguarded edge segment\(s\) on an elevated walkable surface, 101.55 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 2

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `49 edge(s); 77.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[4.77,1.71,-3.35]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick"]}`
- Finding:
> Found 49 unguarded edge segment\(s\) on an elevated walkable surface, 77.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `45 edge(s); 74.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[4.53,1.67,2.76]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick_light"]}`
- Finding:
> Found 45 unguarded edge segment\(s\) on an elevated walkable surface, 74.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `40 edge(s); 74.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-4.93,1.7,3.25]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick"]}`
- Finding:
> Found 40 unguarded edge segment\(s\) on an elevated walkable surface, 74.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `15 edge(s); 25.2 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[6.08,1.7,4.79]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_wood"]}`
- Finding:
> Found 15 unguarded edge segment\(s\) on an elevated walkable surface, 25.2 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `10`
- Limit: `1 connected walkable component`
- Position (meters): `[-7.190984320557489,1.7808942612593741,3.6188153310104534]`
- Targets: `{"nodeNames":["Abandoned_Warehouse_brick","Abandoned_Warehouse_brick_light","Abandoned_Warehouse_brick_dark"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-7.19, 1.78, 3.62\] \(3.23 m²\) and \[-4.65, 1.8, 4\] \(1.37 m²\), approximately 2.57 m apart
- Original finding index: 7
