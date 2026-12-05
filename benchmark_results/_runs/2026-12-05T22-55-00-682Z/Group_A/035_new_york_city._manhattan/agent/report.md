# Walkcheck repair report

- Verdict: REJECT
- Source: `new_york_city._manhattan.glb`
- Source SHA-256: `fe2290e3065713975554395ba39c9a9ab61875703e82f87851c7501da63a3c68`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 336574
- Draw calls: 15
- Estimated VRAM (MiB): 53.03
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 1
- Largest texture (px): 4096
- Scene bounds size (m): `[8.07,2.29,11.93]`

## Profile limits

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 100
- Navigation mesh polygons: 1
- Input triangles: 336574

## Findings (5)

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 1 [texture 0] 4096x4096 85.12 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 1 \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 0

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `3.46`
- Limit: `20`
- Position (meters): `[-2.3263268947601317,-0.8376340150833126,-3.904068851470947]`
- Finding:
> The total agent-valid navmesh area is only 3.46 m², below the profile minimum of 20 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 1

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `659.7148`
- Limit: `10`
- Targets: `{"nodeNames":["Object_3","Object_4","Object_5","Object_6","Object_7","Object_8","Object_9","Object_10","Object_11","Object_12"],"materialNames":["BuildingMat-00360"]}`
- Finding:
> Double-sided surfaces total 659.7148 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 2

### [WARN] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-1.6626`
- Limit: `0.5`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 1.6626 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+1.6626 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 3

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 0.6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-1.95,-0.62,-1.5]`
- Targets: `{"nodeNames":["Object_5"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 0.6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 4
