# Walkcheck repair report

- Verdict: REJECT
- Source: `ccity_building_set_1.glb`
- Source SHA-256: `9289894c493e1cd5c6a3c799d6ca17b66bd7db8a1bbc32f712efd23ed83ea039`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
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

- Triangle budget: `350000`
- Draw-call budget: `150`
- VRAM budget (MiB): `128`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[120,80,120]`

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
- Limit: `150`
- Targets: `{"nodeNames":["polySurface262_CityProps_0","polySurface739_CityProps_0","polySurface264_CityProps_0","polySurface752_CityProps_0","polySurface750_CityProps_0"],"materialNames":["CityProps","FillerBuildings1","FishFactory","LMProjects","Paramount","Pawnshop","FillerBuildings1GLOW","Laundrymat","CityProps1GLOW","WhiteGlow1"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: polySurface262\_CityProps\_0 \(150 primitives\), polySurface739\_CityProps\_0 \(107 primitives\), polySurface264\_CityProps\_0 \(50 primitives\), polySurface752\_CityProps\_0 \(50 primitives\), polySurface750\_CityProps\_0 \(33 primitives\). Top materials by primitive count: CityProps \(490\), FillerBuildings1 \(313\), FishFactory \(94\), LMProjects \(81\), Paramount \(80\). Merge enough groups to save at least 1207 draw calls.
- Original finding index: 0

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `55800`
- Limit: `120`
- Targets: `{"nodeNames":["BD_ConcreteBlock1_RoadsGround_0","LMProjects2_pasted__group65_pasted__pCube39_LMProjects1GLOW_0","LMProjects2_pasted__group65_pasted__pCube39_LMProjects1GLOW_0","LMProjects2_pasted__group65_pasted__pCube40_LMProjects_0","LMProjects2_pasted__group65_pasted__pCube40_LMProjects_0"],"nodeBounds":[{"name":"BD_ConcreteBlock1_RoadsGround_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/BD_ConcreteBlock1/BD_ConcreteBloc…","min":[-38600,0,-22450],"max":[17200,20,950],"position":[-10700,10,-10750],"size":[55800,20,23400]},{"name":"LMProjects2_pasted__group65_pasted__pCube39_LMProjects1GLOW_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects/LMProjects2_pasted__grou…","min":[-34919.57,795.21,-9460.46],"max":[-29684.29,2637.97,-8187.28],"position":[-32301.93,1716.59,-8823.87],"size":[5235.28,1842.76,1273.18]},{"name":"LMProjects2_pasted__group65_pasted__pCube39_LMProjects1GLOW_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects1/LMProjects2_pasted__gro…","min":[-20519.57,795.21,-13060.46],"max":[-15284.29,2637.97,-11787.28],"position":[-17901.93,1716.59,-12423.87],"size":[5235.28,1842.76,1273.18]},{"name":"LMProjects2_pasted__group65_pasted__pCube40_LMProjects_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects/LMProjects2_pasted__grou…","min":[-34919.57,795.21,-9460.46],"max":[-29684.29,2637.97,-8187.28],"position":[-32301.93,1716.59,-8823.87],"size":[5235.28,1842.76,1273.18]},{"name":"LMProjects2_pasted__group65_pasted__pCube40_LMProjects_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects1/LMProjects2_pasted__gro…","min":[-20519.57,795.21,-13060.46],"max":[-15284.29,2637.97,-11787.28],"position":[-17901.93,1716.59,-12423.87],"size":[5235.28,1842.76,1273.18]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis X or choose a profile with larger bounds. Largest nodes on this axis: BD\_ConcreteBlock1\_RoadsGround\_0 \(55800 m, bbox \[-38600, 0, -22450\]–\[17200, 20, 950\]\), LMProjects2\_pasted\_\_group65\_pasted\_\_pCube39\_LMProjects1GLOW\_0 \(5235.28 m, bbox \[-34919.57, 795.21, -9460.46\]–\[-29684.29, 2637.97, -8187.28\]\), LMProjects2\_pasted\_\_group65\_pasted\_\_pCube39\_LMProjects1GLOW\_0 \(5235.28 m, bbox \[-20519.57, 795.21, -13060.46\]–\[-15284.29, 2637.97, -11787.28\]\), LMProjects2\_pasted\_\_group65\_pasted\_\_pCube40\_LMProjects\_0 \(5235.28 m, bbox \[-34919.57, 795.21, -9460.46\]–\[-29684.29, 2637.97, -8187.28\]\), LMProjects2\_pasted\_\_group65\_pasted\_\_pCube40\_LMProjects\_0 \(5235.28 m, bbox \[-20519.57, 795.21, -13060.46\]–\[-15284.29, 2637.97, -11787.28\]\).
- Original finding index: 1

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `3185.6636`
- Limit: `80`
- Targets: `{"nodeNames":["pasted__pCube19_LMProjects_0","pasted__pCube19_LMProjects_0","pasted__pCube19_LMProjects_0","pasted__pCube18_LMProjects_0","pasted__pCube18_LMProjects_0"],"nodeBounds":[{"name":"pasted__pCube19_LMProjects_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects/pasted__group65/pasted__…","min":[-32550,20,-9600],"max":[-32050,2820,-8300],"position":[-32300,1420,-8950],"size":[500,2800,1300]},{"name":"pasted__pCube19_LMProjects_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects1/pasted__group65/pasted_…","min":[-18150,20,-13200],"max":[-17650,2820,-11900],"position":[-17900,1420,-12550],"size":[500,2800,1300]},{"name":"pasted__pCube19_LMProjects_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects2/pasted__group65/pasted_…","min":[-13150,20,-18200],"max":[-11850,2820,-17700],"position":[-12500,1420,-17950],"size":[1300,2800,500]},{"name":"pasted__pCube18_LMProjects_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects/pasted__group65/pasted__…","min":[-32050,20,-9500],"max":[-31400,2520,-8400],"position":[-31725,1270,-8950],"size":[650,2500,1100]},{"name":"pasted__pCube18_LMProjects_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects1/pasted__group65/pasted_…","min":[-17650,20,-13100],"max":[-17000,2520,-12000],"position":[-17325,1270,-12550],"size":[650,2500,1100]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Y or choose a profile with larger bounds. Largest nodes on this axis: pasted\_\_pCube19\_LMProjects\_0 \(2800 m, bbox \[-32550, 20, -9600\]–\[-32050, 2820, -8300\]\), pasted\_\_pCube19\_LMProjects\_0 \(2800 m, bbox \[-18150, 20, -13200\]–\[-17650, 2820, -11900\]\), pasted\_\_pCube19\_LMProjects\_0 \(2800 m, bbox \[-13150, 20, -18200\]–\[-11850, 2820, -17700\]\), pasted\_\_pCube18\_LMProjects\_0 \(2500 m, bbox \[-32050, 20, -9500\]–\[-31400, 2520, -8400\]\), pasted\_\_pCube18\_LMProjects\_0 \(2500 m, bbox \[-17650, 20, -13100\]–\[-17000, 2520, -12000\]\).
- Original finding index: 2

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `23400.0005`
- Limit: `120`
- Targets: `{"nodeNames":["BD_ConcreteBlock1_RoadsGround_0","LMProjects2_pasted__group65_pasted__pCube39_LMProjects1GLOW_0","LMProjects2_pasted__group65_pasted__pCube40_LMProjects_0","LM_Basketball10_Basketball_0","LM_Basketball9_Basketball_0"],"nodeBounds":[{"name":"BD_ConcreteBlock1_RoadsGround_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/BD_ConcreteBlock1/BD_ConcreteBloc…","min":[-38600,0,-22450],"max":[17200,20,950],"position":[-10700,10,-10750],"size":[55800,20,23400]},{"name":"LMProjects2_pasted__group65_pasted__pCube39_LMProjects1GLOW_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects2/LMProjects2_pasted__gro…","min":[-13262.72,795.21,-20569.57],"max":[-11989.54,2637.97,-15334.29],"position":[-12626.13,1716.59,-17951.93],"size":[1273.18,1842.76,5235.28]},{"name":"LMProjects2_pasted__group65_pasted__pCube40_LMProjects_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/Projects2/LMProjects2_pasted__gro…","min":[-13262.72,795.21,-20569.57],"max":[-11989.54,2637.97,-15334.29],"position":[-12626.13,1716.59,-17951.93],"size":[1273.18,1842.76,5235.28]},{"name":"LM_Basketball10_Basketball_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/LM_Basketball10/LM_Basketball10_B…","min":[-9800,20,-11650],"max":[-8000,537.69,-8050],"position":[-8900,278.84,-9850],"size":[1800,517.69,3600]},{"name":"LM_Basketball9_Basketball_0","path":"Sketchfab_model/9c4529a64bd147c6b03660f10745daad.fbx/RootNode/LM_Basketball9/LM_Basketball9_Bas…","min":[-36800,20,-11650],"max":[-35000,537.69,-8050],"position":[-35900,278.84,-9850],"size":[1800,517.69,3600]}]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the scene on axis Z or choose a profile with larger bounds. Largest nodes on this axis: BD\_ConcreteBlock1\_RoadsGround\_0 \(23400 m, bbox \[-38600, 0, -22450\]–\[17200, 20, 950\]\), LMProjects2\_pasted\_\_group65\_pasted\_\_pCube39\_LMProjects1GLOW\_0 \(5235.28 m, bbox \[-13262.72, 795.21, -20569.57\]–\[-11989.54, 2637.97, -15334.29\]\), LMProjects2\_pasted\_\_group65\_pasted\_\_pCube40\_LMProjects\_0 \(5235.28 m, bbox \[-13262.72, 795.21, -20569.57\]–\[-11989.54, 2637.97, -15334.29\]\), LM\_Basketball10\_Basketball\_0 \(3600 m, bbox \[-9800, 20, -11650\]–\[-8000, 537.69, -8050\]\), LM\_Basketball9\_Basketball\_0 \(3600 m, bbox \[-36800, 20, -11650\]–\[-35000, 537.69, -8050\]\).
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
- Measured: `14508186000`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 5

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `14508186000`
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
- Limit: `2`
- Targets: `{"nodeNames":["BD_ConcreteBlock1_RoadsGround_0","Filler_Apartments2_FillerBuildings1_0","pasted__pCube20_LMProjects_0","pasted__pCube27_LMProjects_0","LM_Clinic2_Clinic_0","pasted__pCube19_LMProjects_0","Filler_SalsT8_group8_pCube11_FillerBuildings1_0","polySurface139_FillerBuildings1_0","pCube6_Paramount_0","pasted__BD_ConcreteBlock1_RoadsGround_0"],"materialNames":["RoadsGround","FillerBuildings1","LMProjects","Clinic","Paramount","FishFactory","Pawnshop","Basketball","CityProps","Laundrymat"]}`
- Finding:
> Double-sided surfaces total 1940223232.5193 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 7

### [WARN] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `55800`
- Limit: `expected dimensions around 10-12000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 8
