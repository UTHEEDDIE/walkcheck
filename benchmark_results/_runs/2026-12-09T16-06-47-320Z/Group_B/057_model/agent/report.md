# Walkcheck repair report

- Verdict: REJECT
- Source: `model.glb`
- Source SHA-256: `0359b6f61bc56bf14d2b8c25c033a85babd5058a5852ee8304eb106837f8ab95`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 22004
- Draw calls: 15
- Estimated VRAM (MiB): 8.91
- Walkable area (%): 65.85
- Floor openings: 0
- Navigation mesh polygons: 4
- Largest texture (px): 512
- Scene bounds size (m): `[4.91,3.49,9.58]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 65.85
- Navigation mesh polygons: 4
- Input triangles: 22004

## Findings (7)

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `5 node(s); 41.76 / 93.48 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[-0.28,1.38,3.76]`
- Targets: `{"nodeNames":["aged oak boards","dark stained walnut","worn iron","aged brass","rusted iron"],"materialNames":["aged oak boards","dark stained walnut","worn iron","aged brass","rusted iron"]}`
- Finding:
> Found 5 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side. Affected nodes \(up to 5\): aged oak boards: 85.42% exposed \(21.23 / 24.85 m²\), node center \[-0.28, 1.38, 3.76\], sample points \[-0.84, 1.78, 4.32\], \[-1.15, 2.06, 4.3\], \[-1.1, 1.78, 3.48\], \[-0.79, 2.06, 3.5\], \[-1.11, 0.26, 1.81\]; dark stained walnut: 23.19% exposed \(10.54 / 45.46 m²\), node center \[-0.38, 1.18, 3.79\], sample points \[0.61, 0.54, 7.3\], \[0.09, 0.42, 7.3\], \[1.64, 0.58, 1.2\], \[1.64, 0.78, 1.5\], \[-1.68, 1.75, 0.95\]; worn iron: 62.74% exposed \(7.01 / 11.18 m²\), node center \[-0.41, 1.48, 3.64\], sample points \[1.02, 0.33, 2.97\], \[-0.47, 0.28, 3.8\], \[-0.72, 0.28, 4.35\], \[-0.22, 0.12, 3.79\], \[-0.45, 0.72, 3.8\]; aged brass: 53.18% exposed \(2.02 / 3.8 m²\), node center \[0, 1.55, 3.99\], sample points \[1.09, 0.08, 2.93\], \[1.07, 0.08, 5.13\], \[1.07, 0.08, 2.93\], \[-0.66, 0.3, 3.74\], \[-0.04, 0.3, 3.72\]; rusted iron: 11.57% exposed \(0.95 / 8.19 m²\), node center \[0.01, 1.47, 4.24\], sample points \[1.68, 0.94, 3.36\], \[1.68, 0.98, 3.75\], \[0.68, 0.94, 3.75\], \[0.68, 0.98, 3.36\], \[1.35, 0.94, 4.14\].
- Original finding index: 0

### [ERROR] `L4_BOTTLENECK`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.22`
- Limit: `0.9`
- Position (meters): `[-1.5363572325025285,0.46999999284744265,6.418642881938389]`
- Targets: `{"nodeNames":["world","flagstone floor","aged red brick"]}`
- Finding:
> A route bottleneck is narrower than the configured agent clearance.
- Suggested fix:
> Widen the passage or refine voxel resolution for a more precise estimate.
- Original finding index: 1

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.92`
- Limit: `6`
- Position (meters): `[0.7210832436879475,0.16999999284744274,5.417055580351088]`
- Finding:
> The total agent-valid navmesh area is only 0.92 m², below the profile minimum of 6 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 2

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `29.0812`
- Limit: `2`
- Targets: `{"nodeNames":["crimson velvet curtains","dusty canvas cloth"],"materialNames":["crimson velvet curtains","dusty canvas cloth"]}`
- Finding:
> Double-sided surfaces total 29.0812 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 3

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.43`
- Limit: `0.25`
- Targets: `{"nodeNames":["world"]}`
- Finding:
> The scene bottom is 0.43 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.43 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 4

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 5.25 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-0.65,0.75,7.26]`
- Targets: `{"nodeNames":["dark green bottle glass"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 5.25 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 5

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 1.2 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[1.09,0.81,7.55]`
- Targets: `{"nodeNames":["crimson velvet curtains"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 1.2 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 6
