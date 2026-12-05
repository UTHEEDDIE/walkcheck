# Walkcheck repair report

- Verdict: REJECT
- Source: `white_mesh.glb`
- Source SHA-256: `58a4920db48bb6e21fa6e9da10c8b8ec62847adacbe8bcf264b5bfc263232eb5`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 789246
- Draw calls: 1
- Estimated VRAM (MiB): 13.54
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 1
- Largest texture (px): 0
- Scene bounds size (m): `[1.94,0.66,1.96]`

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
- Navigation mesh polygons: 1
- Input triangles: 789246

## Findings (8)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `789246`
- Limit: `150000`
- Targets: `{"nodeNames":["tmpnqae5how.ply"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: tmpnqae5how.ply \(789,246 tris\).
- Original finding index: 0

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `1.9567`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 1

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-0.001508245468139685,0.35536263585090644,-0.0979918599128724]`
- Targets: `{"nodeNames":["world","tmpnqae5how.ply"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 2

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 3

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 4

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0.76`
- Limit: `12`
- Position (meters): `[-0.001508245468139685,0.35536263585090644,-0.0979918599128724]`
- Finding:
> The total agent-valid navmesh area is only 0.76 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 5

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
- Original finding index: 6

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-0.3446`
- Limit: `0.25`
- Targets: `{"nodeNames":["world"]}`
- Finding:
> The scene bottom is 0.3446 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+0.3446 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 7
