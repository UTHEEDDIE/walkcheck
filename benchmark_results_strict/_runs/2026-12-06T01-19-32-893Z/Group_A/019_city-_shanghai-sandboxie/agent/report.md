# Walkcheck repair report

- Verdict: REJECT
- Source: `city-_shanghai-sandboxie.glb`
- Source SHA-256: `cd13bf00124f2b7cc1a86b53ce1c0fa01a1c7f07e36432a1bbd6a0eb92b3dcd9`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 417252
- Draw calls: 24
- Estimated VRAM (MiB): 45.7
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 1
- Largest texture (px): 0
- Scene bounds size (m): `[2.3,0.42,2.38]`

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
- Input triangles: 416932

## Findings (8)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `417252`
- Limit: `150000`
- Targets: `{"nodeNames":["Shanghai-01_city_0","Shanghai-06_city_0","Shanghai-05_city_0","Shanghai-07_city_0","04-dongfangmingzhu_dongfangmingzhu_0"]}`
- Finding:
> Triangle count exceeds the profile budget.
- Suggested fix:
> Decimate the heaviest mesh nodes listed in targets. Top nodes: Shanghai-01\_city\_0 \(194,471 tris\), Shanghai-06\_city\_0 \(52,985 tris\), Shanghai-05\_city\_0 \(46,566 tris\), Shanghai-07\_city\_0 \(36,092 tris\), 04-dongfangmingzhu\_dongfangmingzhu\_0 \(20,321 tris\).
- Original finding index: 0

### [ERROR] `L2_SCALE_ANOMALY`

- Layer: `L2`
- Agent: `—`
- Measured: `2.3807`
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
- Position (meters): `[-1.0951456035663092,0.10266942103719784,-0.9467674984460861]`
- Targets: `{"nodeNames":["Object_27","Shanghai-06_city_0","Shanghai-06_city_0"]}`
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
- Measured: `1.45`
- Limit: `12`
- Position (meters): `[-1.0951456035663092,0.10266942103719784,-0.9467674984460862]`
- Finding:
> The total agent-valid navmesh area is only 1.45 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 5

### [WARN] `L1_UV_OUT_OF_RANGE`

- Layer: `L1`
- Agent: `—`
- Measured: `14`
- Limit: `material/UV contract`
- Targets: `{"nodeNames":["Shanghai-01_city_0","Shanghai-07_city_0","01-shanghaizhongxindasha_shanghaizhongxindasha_0","04-dongfangmingzhu_dongfangmingzhu_0","02-huanqiujinrongzhongxin_huanqiujinrongzhongxin_0","03-jinmaodasha_jjinmaodasha_0","Shanghai-06_city_0","Shanghai-05_city_0","Shanghai-04_city_0","Shanghai-03_city_0"],"materialNames":["city","shanghaizhongxindasha","dongfangmingzhu","huanqiujinrongzhongxin","jjinmaodasha","text"]}`
- Finding:
> UV coordinates leave \[0,1\] on a CLAMP\_TO\_EDGE texture, or contain an exporter anomaly \(\|u\| or \|v\| &gt; 100\).
- Suggested fix:
> Set wrapS/wrapT to REPEAT for tiling materials, keep UVs inside \[0,1\] for CLAMP\_TO\_EDGE textures, and repair corrupted UV exports.
- Original finding index: 6

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 7
