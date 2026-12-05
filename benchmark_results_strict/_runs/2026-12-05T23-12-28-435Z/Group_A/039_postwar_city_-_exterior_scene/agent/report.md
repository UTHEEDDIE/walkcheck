# Walkcheck repair report

- Verdict: REJECT
- Source: `postwar_city_-_exterior_scene.glb`
- Source SHA-256: `f60696db9ca9eb372502408231d35c26b1e6aac879061172dd8405b9697e3515`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 166600
- Draw calls: 81
- Estimated VRAM (MiB): 181.76
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 4096
- Scene bounds size (m): `[168.09,69.07,168.09]`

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
- Input triangles: 166600

## Findings (13)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `166600`
- Limit: `150000`
- Targets: `{"nodeNames":["Icosphere.366_0","IVY_Curve.001_0","IVY_Curve.001_1","Plane.001_0","Sphere_0"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Icosphere.366\_0 \(60,000 tris\), IVY\_Curve.001\_0 \(24,136 tris\), IVY\_Curve.001\_1 \(13,056 tris\), Plane.001\_0 \(12,096 tris\), Sphere\_0 \(8,192 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `81`
- Limit: `80`
- Targets: `{"nodeNames":["42526024_0","42526024.001_0","42526024.005_0","42526024.006_0","42526024.007_0"],"materialNames":["wall.002","wall.003","wall.buidings.002","wall.buidings.003","auvent","ciel","cote-batiment","cote-batiment.001","cote-batiment.002","cote-batiment.003"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: 42526024\_0 \(1 primitives\), 42526024.001\_0 \(1 primitives\), 42526024.005\_0 \(1 primitives\), 42526024.006\_0 \(1 primitives\), 42526024.007\_0 \(1 primitives\). Top materials by primitive count: wall.002 \(2\), wall.003 \(2\), wall.buidings.002 \(2\), wall.buidings.003 \(2\), auvent \(1\). Merge enough groups to save at least 1 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `181.7597`
- Limit: `48`
- Targets: `{"textureNames":["Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 7 [texture 6] 4096x4096 85.12 MiB","Texture 8 [texture 7] 4096x4096 85.12 MiB","Texture 20 [texture 19] 4096x4096 85.12 MiB","Texture 1 [texture 0] 4096x2048 42.56 MiB"],"nodeNames":["Icosphere.366_0","IVY_Curve.001_0","IVY_Curve.001_1","Plane.001_0","Sphere_0"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 7 \[texture 6\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 8 \[texture 7\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 20 \[texture 19\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 1 \[texture 0\], 4096×2048: 42.56 MiB raw RGBA8; about 10.64 MiB effective
- Original finding index: 2

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 3 [texture 2] 4096x4096 85.12 MiB","Texture 7 [texture 6] 4096x4096 85.12 MiB","Texture 8 [texture 7] 4096x4096 85.12 MiB","Texture 20 [texture 19] 4096x4096 85.12 MiB","Texture 1 [texture 0] 4096x2048 42.56 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 3 \[texture 2\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 7 \[texture 6\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 8 \[texture 7\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 20 \[texture 19\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 1 \[texture 0\], 4096×2048: 42.56 MiB raw RGBA8; about 10.64 MiB effective
- Original finding index: 3

### [ERROR] `L2_BOUNDS_X`

- Layer: `L2`
- Agent: `—`
- Measured: `168.0863`
- Limit: `50`
- Targets: `{"nodeNames":["Sphere_0","42526024.001_0","42526024_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 4

### [ERROR] `L2_BOUNDS_Y`

- Layer: `L2`
- Agent: `—`
- Measured: `69.0679`
- Limit: `30`
- Targets: `{"nodeNames":["Sphere_0","42526024.007_0","42526024.010_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 5

### [ERROR] `L2_BOUNDS_Z`

- Layer: `L2`
- Agent: `—`
- Measured: `168.0863`
- Limit: `50`
- Targets: `{"nodeNames":["Sphere_0","42526024.001_0","42526024.014_0"]}`
- Finding:
> The asset dimensions exceed the profile bounds.
- Suggested fix:
> Reduce the asset size or choose a profile with matching bounds.
- Original finding index: 6

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-14.0095`
- Limit: `0.25`
- Targets: `{"nodeNames":["Sketchfab_model"]}`
- Finding:
> The scene bottom is 14.0095 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+14.0095 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 7

### [ERROR] `L3_GRID_LIMIT`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1962801`
- Limit: `400000`
- Finding:
> Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.
- Suggested fix:
> Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.
- Original finding index: 8

### [ERROR] `L4_GRID_LIMIT`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `1962801`
- Limit: `800000`
- Finding:
> Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.
- Suggested fix:
> Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.
- Original finding index: 9

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["TexturesCom_NaturePlants0052_1_alphamasked_S.134_0"],"materialNames":["TexturesCom_NaturePlants0052_1_alphamasked_S"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 10

### [WARN] `L1_DOUBLE_SIDED_HEAVY`

- Layer: `L1`
- Agent: `—`
- Measured: `58379.8392`
- Limit: `10`
- Targets: `{"nodeNames":["TexturesCom_BuildingsDerelict0001_M_0","TexturesCom_BuildingsDerelict0001_M_1","TexturesCom_BuildingsHouseOld0007_M_0","TexturesCom_BuildingsHouseOld0007_M_1","TexturesCom_BuildingsHouseOld0005_M_0","TexturesCom_BuildingsHouseOld0005_M_1","TexturesCom_HighRiseResidential0035_S_0","TexturesCom_HighRiseResidential0035_S_1","TexturesCom_Shops0244_S_0","TexturesCom_BuildingsDerelict0068_S_0"],"materialNames":["TexturesCom_BuildingsDerelict0001_M","cote-batiment.001","TexturesCom_BuildingsHouseOld0007_M","cote-batiment","TexturesCom_BuildingsHouseOld0005_M","cote-batiment.002","TexturesCom_HighRiseResidential0035_S","cote-batiment.004","TexturesCom_Shops0244_S","TexturesCom_BuildingsDerelict0068_S"]}`
- Finding:
> Double-sided surfaces total 58379.8392 m² of world-space area; doubled fragment work can hide inverted normals.
- Suggested fix:
> Disable doubleSided after fixing winding; keep it only for intentional thin cards or foliage.
- Original finding index: 11

### [WARN] `L2_BOUNDS_OUTLIER`

- Layer: `L2`
- Agent: `—`
- Measured: `2`
- Limit: `0 nodes outside the compact geometry bounds`
- Position (meters): `[10.04,20.52,-9.12]`
- Finding:
> A small amount of geometry expands the scene bounds away from the compact asset.
- Suggested fix:
> Review the listed nodes; distant cameras, background meshes, and accidental exports often cause this pattern.
>
> Nodes and coordinates: Sphere\_0 at \[10.04, 20.52, -9.12\] \(8192 triangles\); 42526024.001\_0 at \[8.33, -0.16, -19.57\] \(1096 triangles\)
- Original finding index: 12
