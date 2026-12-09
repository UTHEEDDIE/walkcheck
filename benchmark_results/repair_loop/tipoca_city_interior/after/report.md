# Walkcheck repair report

- Verdict: REJECT
- Source: `optimized.glb`
- Source SHA-256: `31064af32652673f32b4ad4fa408d1620e555ff0e13ecf619669bb7e862188b6`
- Analysis input limit (MiB): 256
- Asset type: `building`
- Policy profile: Playable interior (`playable-interior`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 87058
- Draw calls: 14
- Estimated VRAM (MiB): 1.19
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

## Findings (4)

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-1.3303`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 1.3303 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+1.3303 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 0

### [WARN] `L2_DEGENERATE_TRIANGLES`

- Layer: `L2`
- Agent: `—`
- Measured: `301`
- Limit: `0`
- Targets: `{"nodeNames":["(unnamed mesh node)"]}`
- Finding:
> Found 301 zero-area or non-finite triangle\(s\) across 1 mesh node\(s\).
- Suggested fix:
> Remove degenerate faces and duplicate vertices before export; they waste triangles and can break normals/tangents.
- Original finding index: 1

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["(unnamed mesh node)"],"materialNames":["standardSurface5"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 2

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `447.3253`
- Limit: `2`
- Targets: `{"nodeNames":["(unnamed mesh node)"],"materialNames":["standardSurface2","standardSurface5","standardSurface14","standardSurface7","standardSurface6","standardSurface13","standardSurface3","standardSurface4","standardSurface18","standardSurface17"]}`
- Finding:
> Double-sided surfaces total 447.3253 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 3
