# Walkcheck repair report

- Verdict: REJECT
- Source: `sample.glb`
- Source SHA-256: `af0d9f34c09650e06e8e41d07d725cce7000026592da139d90e998f5c6a211f9`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 33987
- Draw calls: 1
- Estimated VRAM (MiB): 2.21
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 1024
- Scene bounds size (m): `[1,0.48,0.64]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (3)

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.2362`
- Limit: `0.05`
- Targets: `{"nodeNames":["world"]}`
- Finding:
> The scene bottom is 0.2362 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.2362 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 0

### [WARN] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `33987`
- Limit: `30000`
- Targets: `{"nodeNames":["geometry_0"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Plan a decimation pass before the asset grows past 50,000 triangles. Top nodes: geometry\_0 \(33,987 tris\).
- Original finding index: 1

### [WARN] `L2_DEGENERATE_TRIANGLES`

- Layer: `L2`
- Agent: `—`
- Measured: `2`
- Limit: `0`
- Targets: `{"nodeNames":["geometry_0"]}`
- Finding:
> Found 2 zero-area or non-finite triangle\(s\) across 1 mesh node\(s\).
- Suggested fix:
> Remove degenerate faces and duplicate vertices before export; they waste triangles and can break normals/tangents.
- Original finding index: 2
