# Walkcheck repair report

- Verdict: REJECT
- Source: `white_mesh.glb`
- Source SHA-256: `58a4920db48bb6e21fa6e9da10c8b8ec62847adacbe8bcf264b5bfc263232eb5`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Game prop (`game-prop`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 789246
- Draw calls: 1
- Estimated VRAM (MiB): 13.54
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 0
- Scene bounds size (m): `[1.94,0.66,1.96]`

## Profile limits

- Triangle budget: `50000`
- Draw-call budget: `16`
- VRAM budget (MiB): `32`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[20,20,20]`

## Findings (3)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `789246`
- Limit: `50000`
- Targets: `{"nodeNames":["tmpnqae5how.ply"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: tmpnqae5how.ply \(789,246 tris\).
- Original finding index: 0

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.3446`
- Limit: `0.05`
- Targets: `{"nodeNames":["world"]}`
- Finding:
> The scene bottom is 0.3446 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.3446 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 1

### [WARN] `L2_DEGENERATE_TRIANGLES`

- Layer: `L2`
- Agent: `—`
- Measured: `2`
- Limit: `0`
- Targets: `{"nodeNames":["tmpnqae5how.ply"]}`
- Finding:
> Found 2 zero-area or non-finite triangle\(s\) across 1 mesh node\(s\).
- Suggested fix:
> Remove degenerate faces and duplicate vertices before export; they waste triangles and can break normals/tangents.
- Original finding index: 2
