# Walkcheck repair report

- Verdict: REJECT
- Source: `ccity_building_set_1.glb`
- Source SHA-256: `9289894c493e1cd5c6a3c799d6ca17b66bd7db8a1bbc32f712efd23ed83ea039`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 31050
- Draw calls: 1357
- Estimated VRAM (MiB): 11.97
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 1024
- Scene bounds size (m): `[55800,3185.66,23400]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 0
- Navigation mesh polygons: 0
- Input triangles: 31050

## Findings (9)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `1357`
- Limit: `80`
- Targets: `{"nodeNames":["polySurface262_CityProps_0","polySurface739_CityProps_0","polySurface264_CityProps_0","polySurface752_CityProps_0","polySurface750_CityProps_0"],"materialNames":["CityProps","FillerBuildings1","FishFactory","LMProjects","Paramount","Pawnshop","FillerBuildings1GLOW","Laundrymat","CityProps1GLOW","WhiteGlow1"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: polySurface262\_CityProps\_0 \(150 primitives\), polySurface739\_CityProps\_0 \(107 primitives\), polySurface264\_CityProps\_0 \(50 primitives\), polySurface752\_CityProps\_0 \(50 primitives\), polySurface750\_CityProps\_0 \(33 primitives\). Top materials by primitive count: CityProps \(490\), FillerBuildings1 \(313\), FishFactory \(94\), LMProjects \(81\), Paramount \(80\). Merge enough groups to save at least 1277 draw calls.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `55800`
- Limit: `50`
- Targets: `{"nodeNames":["BD_ConcreteBlock1_RoadsGround_0","LMProjects2_pasted__group65_pasted__pCube39_LMProjects1GLOW_0","LMProjects2_pasted__group65_pasted__pCube39_LMProjects1GLOW_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `3185.6636`
- Limit: `30`
- Targets: `{"nodeNames":["pasted__pCube19_LMProjects_0","pasted__pCube19_LMProjects_0","pasted__pCube19_LMProjects_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `23400.0005`
- Limit: `50`
- Targets: `{"nodeNames":["BD_ConcreteBlock1_RoadsGround_0","LMProjects2_pasted__group65_pasted__pCube39_LMProjects1GLOW_0","LMProjects2_pasted__group65_pasted__pCube40_LMProjects_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 3

### [ERROR] `L2_NEGATIVE_SCALE`

- Layer: `L2`
- Agent: `—`
- Measured: `6`
- Limit: `positive-determinant world matrix`
- Targets: `{"nodeNames":["pCube17_FillerBuildings1_0","pCube17_FillerBuildings1_0","pCube17_FillerBuildings1_0","pCube17_FillerBuildings1_0","pCube17_FillerBuildings1_0","pCube17_FillerBuildings1_0"]}`
- Finding:
> Found 6 mesh node\(s\) with a negative world-matrix determinant. Mirrored transforms invert normals and backface winding.
- Suggested fix:
> Apply the scale in Blender \(Object &gt; Apply &gt; Scale\), or remove the negative axis scale, then re-export.
- Original finding index: 4

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `90675465000`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 5

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `90675465000`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 6

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `1940223232.5193`
- Limit: `10`
- Targets: `{"nodeNames":["pCube2_Paramount_0","polySurface1_Paramount_0","polySurface4_Paramount_0","polySurface9_Paramount_0","polySurface10_Paramount_0","polySurface11_Paramount_0","polySurface12_Paramount_0","pCube4_Paramount_0","pCube5_Paramount_0","pCube6_Paramount_0"],"materialNames":["Paramount","Paramount1GLOW","FillerBuildings1","FillerBuildings1GLOW","CityProps","CityProps1GLOW","RedGLOW","GreenGlow","WhiteGlow1","elise"]}`
- Finding:
> Double-sided surfaces total 1940223232.5193 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 7

### [WARN] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `55800`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 8
