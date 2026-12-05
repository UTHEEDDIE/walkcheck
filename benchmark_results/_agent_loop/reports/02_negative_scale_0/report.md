# Walkcheck repair report

- Verdict: REJECT
- Source: `02_negative_scale.glb`
- Source SHA-256: `d1763c9d6717dfd272e1d0b3c661c86cb81df981bd68af4bd933e20c8977a38a`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 86
- Draw calls: 1
- Estimated VRAM (MiB): 0
- Walkable area (%): 0
- Floor openings: 1
- Navigation mesh polygons: 0
- Largest texture (px): 0
- Scene bounds size (m): `[8,2.5,4]`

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
- Input triangles: 86

## Findings (3)

### [ERROR] `L2_NEGATIVE_SCALE`

- Layer: `L2`
- Agent: `—`
- Measured: `1`
- Limit: `positive-determinant world matrix`
- Targets: `{"nodeNames":["STRUCTURE_demo"]}`
- Finding:
> Found 1 mesh node\(s\) with a negative world-matrix determinant. Mirrored transforms invert normals and backface winding.
- Suggested fix:
> Apply the scale in Blender \(Object &gt; Apply &gt; Scale\), or remove the negative axis scale, then re-export.
- Original finding index: 0

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `1 node(s); 136.86 / 137.46 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[-4,1.25,2]`
- Targets: `{"nodeNames":["STRUCTURE_demo"],"materialNames":["(default material)"]}`
- Finding:
> Found 1 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): STRUCTURE\_demo: 99.56% exposed \(136.86 / 137.46 m²\), node center \[-4, 1.25, 2\], sample points \[-2.67, 1.67, 0\], \[-5.33, 0.83, 0\], \[-5.33, 0.83, 0.12\], \[-2.67, 1.67, 0.12\], \[-2.67, 1.67, 3.88\].
- Original finding index: 1

### [ERROR] `L4_NAVMESH_EMPTY`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `0`
- Limit: `> 0 connected polygons`
- Finding:
> No connected navigation mesh remains for the configured agent.
- Suggested fix:
> Widen passages, raise low ceilings, and check floor orientation.
- Original finding index: 2
