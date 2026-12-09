# Walkcheck repair report

- Verdict: WARN
- Source: `fixed.glb`
- Source SHA-256: `16deebeb13fc60a49693535d5447f122b96396fa23c23ee24df374dd72e54e4b`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 87058
- Draw calls: 14
- Estimated VRAM (MiB): 3.97
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 22
- Largest texture (px): 0
- Scene bounds size (m): `[5.24,3.15,21.5]`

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
- Navigation mesh polygons: 22
- Input triangles: 87058

## Findings (2)

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["interior_standardSurface5_0"],"materialNames":["standardSurface5"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 0

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `447.2997`
- Limit: `2`
- Targets: `{"nodeNames":["interior_standardSurface2_0","interior_standardSurface7_0","interior_standardSurface5_0","interior_standardSurface6_0","door_left_standardSurface4_0","door_rigth_standardSurface3_0","interior_standardSurface13_0","interior_standardSurface14_0","Cable:Main_Cablesvellumobject1_standardSurface18_0","Cable:group1pre_subcablevellumobject1_standardSurface17_0"],"materialNames":["standardSurface2","standardSurface7","standardSurface5","standardSurface6","standardSurface4","standardSurface3","standardSurface13","standardSurface14","standardSurface18","standardSurface17"]}`
- Finding:
> Double-sided surfaces total 447.2997 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 1
