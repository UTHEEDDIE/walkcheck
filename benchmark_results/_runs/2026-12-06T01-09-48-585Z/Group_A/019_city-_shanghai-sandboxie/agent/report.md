# Walkcheck repair report

- Verdict: REJECT
- Source: `city-_shanghai-sandboxie.glb`
- Source SHA-256: `cd13bf00124f2b7cc1a86b53ce1c0fa01a1c7f07e36432a1bbd6a0eb92b3dcd9`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 417252
- Draw calls: 24
- Estimated VRAM (MiB): 45.7
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 0
- Scene bounds size (m): `[2.3,0.42,2.38]`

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
- Input triangles: 416932

## Findings (5)

### [ERROR] `L1_TRIANGLE_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `417252`
- Limit: `350000`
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
- Limit: `expected dimensions around 10-12000 m`
- Finding:
> The asset scale is outside the expected range.
- Suggested fix:
> Check the source units and export scale.
- Original finding index: 1

### [ERROR] `L4_NAVMESH_EMPTY`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `34`
- Limit: `> 0 connected polygons`
- Finding:
> No connected navigation mesh remains for the configured agent.
- Suggested fix:
> Widen passages, raise low ceilings, and check floor orientation.
- Original finding index: 2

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
- Original finding index: 3

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 4
