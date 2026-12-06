# Walkcheck repair report

- Verdict: REJECT
- Source: `2024_porsche_992_gt3_r.glb`
- Source SHA-256: `087f4440f8f36e25f1059878ca022c7daa41fbf375b39e8db615232d5d0822bd`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 489304
- Draw calls: 151
- Estimated VRAM (MiB): 70.53
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 4096
- Scene bounds size (m): `[0.02,0.01,0.05]`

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
- Input triangles: 482770

## Findings (10)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `489304`
- Limit: `150000`
- Targets: `{"nodeNames":["Object_324","Object_96","Object_314","Object_321","Object_93"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Object\_324 \(76,343 tris\), Object\_96 \(72,673 tris\), Object\_314 \(52,256 tris\), Object\_321 \(30,729 tris\), Object\_93 \(15,457 tris\).
- Original finding index: 0

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `151`
- Limit: `80`
- Targets: `{"nodeNames":["Object_10","Object_102","Object_105","Object_108","Object_111"],"materialNames":["INT_LED","PHISICS_DASH_1","AUX_LIGHT_Porsche992","EXT_Details_1","EXT_Emissive_Light_Rear_0","INT_DECALS","EXT_Carpaint_Inst","INT_Occlusion_Inst","INT_Windows","MIRROR"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Object\_10 \(1 primitives\), Object\_102 \(1 primitives\), Object\_105 \(1 primitives\), Object\_108 \(1 primitives\), Object\_111 \(1 primitives\). Top materials by primitive count: INT\_LED \(16\), PHISICS\_DASH\_1 \(15\), AUX\_LIGHT\_Porsche992 \(8\), EXT\_Details\_1 \(5\), EXT\_Emissive\_Light\_Rear\_0 \(5\). Merge enough groups to save at least 71 draw calls.
- Original finding index: 1

### [ERROR] `L1_VRAM_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `70.5312`
- Limit: `48`
- Targets: `{"textureNames":["Texture 13 [texture 12] 4096x4096 85.12 MiB","Texture 4 [texture 3] 1024x1024 5.32 MiB","Texture 5 [texture 4] 1024x1024 5.32 MiB","Texture 6 [texture 5] 1024x1024 5.32 MiB","Texture 7 [texture 6] 1024x1024 5.32 MiB"],"nodeNames":["Object_324","Object_96","Object_314","Object_321","Object_93"]}`
- Finding:
> Estimated runtime VRAM exceeds the profile budget.
- Suggested fix:
> Reduce texture sizes, texture count, or vertex and index data.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 13 \[texture 12\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 4 \[texture 3\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
> - Texture 5 \[texture 4\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
> - Texture 6 \[texture 5\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
> - Texture 7 \[texture 6\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
- Original finding index: 2

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["Texture 13 [texture 12] 4096x4096 85.12 MiB","Texture 4 [texture 3] 1024x1024 5.32 MiB","Texture 5 [texture 4] 1024x1024 5.32 MiB","Texture 6 [texture 5] 1024x1024 5.32 MiB","Texture 7 [texture 6] 1024x1024 5.32 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - Texture 13 \[texture 12\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
> - Texture 4 \[texture 3\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
> - Texture 5 \[texture 4\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
> - Texture 6 \[texture 5\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
> - Texture 7 \[texture 6\], 1024×1024: 5.32 MiB raw RGBA8; about 1.33 MiB effective
- Original finding index: 3

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `0.0477`
- Limit: `expected dimensions around 4-5000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 4

### [ERROR] `L4_NAVMESH_EMPTY`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0`
- Limit: `> 0 connected polygons`
- Finding:
> No connected navigation mesh remains for the configured agent.
- Suggested fix:
> Widen passages, raise low ceilings, and check floor orientation.
- Original finding index: 5

### [WARN] `L1_TEXEL_DENSITY`

- Layer: `L1`
- Agent: `—`
- Measured: `85909.0727`
- Limit: `px per meter`
- Targets: `{"textureNames":["Texture 1 512x512","Texture 2 512x512","Texture 3 1024x256","Texture 4 1024x1024","Texture 5 1024x1024"]}`
- Finding:
> A 4096px texture is used on a 0.05m object; texel density is likely wasted.
- Suggested fix:
> Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.
- Original finding index: 6

### [WARN] `L1_UV_OUT_OF_RANGE`

- Layer: `L1`
- Agent: `—`
- Measured: `4`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Object_129","Object_132","Object_183","Object_201"],"materialNames":["AUX_LIGHT_Porsche992","EXT_CALIPER","EXT_CALIPER_1"]}`
- Finding:
> UV coordinates leave \[0,1\] on a CLAMP\_TO\_EDGE texture, or contain an exporter anomaly \(\|u\| or \|v\| &gt; 100\).
- Suggested fix:
> Set wrapS/wrapT to REPEAT for tiling materials, keep UVs inside \[0,1\] for CLAMP\_TO\_EDGE textures, and repair corrupted UV exports.
- Original finding index: 7

### [WARN] `L1_ALPHA_BLEND_MATERIAL`

- Layer: `L1`
- Agent: `—`
- Measured: `8`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Object_13","Object_28","Object_40","Object_58","Object_69","Object_72","Object_81","Object_327"],"materialNames":["EXT_RIM","EXT_RIM_1","EXT_RIM_3","EXT_RIM_5","EXT_Glass_Emissive_Rear","EXT_Glass_Emissive_Front","EXT_Windows","INT_Windows"]}`
- Finding:
> Large primitives use ALPHA\_MODE\_BLEND, which can break depth sorting and mobile compatibility.
- Suggested fix:
> Use OPAQUE or MASK for opaque architecture; keep BLEND for glass and foliage only.
- Original finding index: 8

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `80`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 9
