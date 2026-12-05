# Walkcheck repair report

- Verdict: REJECT
- Source: `low_poly_building.glb`
- Source SHA-256: `75757739323f77bb69effb1f2994efbd42fb36d5738b1e7a700a9cd5e6540296`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 4704
- Draw calls: 17
- Estimated VRAM (MiB): 3.18
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 3
- Largest texture (px): 512
- Scene bounds size (m): `[5.44,7.08,6.95]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 100
- Navigation mesh polygons: 3
- Input triangles: 4674

## Findings (1)

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `7 node(s); 171.74 / 195.11 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[-0.09,2.86,-0.11]`
- Targets: `{"nodeNames":["Walls","Window_B","Window_N","Flower_Box_1","Flower_Box_2","Trim_detail","Trim"],"materialNames":["Walls","Window_B","Window_N","Flower_Box_1","Flower_Box_2","Trim_detail","Trim"]}`
- Finding:
> Found 7 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Walls: 100% exposed \(97.61 / 97.61 m²\), node center \[-0.09, 2.86, -0.11\], sample points \[1.96, 3.94, -0.44\], \[-2.13, 3.94, -1.64\], \[0.51, 3.94, -3.09\], \[-0.68, 3.94, 1\], \[1.83, 2.17, -1.76\]; Window\_B: 78.55% exposed \(38.56 / 49.09 m²\), node center \[-0.09, 3.03, -0.13\], sample points \[1.93, 3.2, -1.99\], \[1.07, 3.2, -3.06\], \[-0.99, 3.2, -3.06\], \[1.93, 3.2, 0.07\], \[-1.17, 3.2, 0.98\]; Window\_N: 82.14% exposed \(20.67 / 25.16 m²\), node center \[-0.09, 2.9, -0.19\], sample points \[-1.66, 1.36, 1.73\], \[-0.72, 1.35, -2.92\], \[1.93, 3.2, -0.97\], \[1.82, 1.35, 0.07\], \[1.82, 1.35, -2\]; Flower\_Box\_1: 100% exposed \(7.1 / 7.1 m²\), node center \[-0.09, 3.27, -1.05\], sample points \[2.4, 4.15, -2.19\], \[2.39, 4.07, -1.96\], \[0.86, 4.15, -3.53\], \[1.09, 4.07, -3.53\], \[-1.19, 4.15, -3.53\]; Flower\_Box\_2: 100% exposed \(3.57 / 3.57 m²\), node center \[-0.09, 3.27, -1.05\], sample points \[2.4, 4.15, -1.17\], \[2.39, 4.07, -0.94\], \[-0.17, 4.15, -3.53\], \[0.06, 4.07, -3.53\], \[2.27, 2.34, -1.17\].
- Original finding index: 0
