# Walkcheck repair report

- Verdict: REJECT
- Source: `neon_alley_3d_detailed.glb`
- Source SHA-256: `1f64fe259926d8ef77cb75923c865a6a7e08cfce3c060d22981e1df02ca730e7`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 8106
- Draw calls: 512
- Estimated VRAM (MiB): 3.72
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 1024
- Scene bounds size (m): `[16.5,21,9.49]`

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
- Input triangles: 8082

## Findings (7)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `512`
- Limit: `150`
- Targets: `{"nodeNames":["Arch pier -1","Arch pier 1","Arch stone footing -1","Arch stone footing 1","Arch voussoir 00"],"materialNames":["Blackened steel","Worn concrete","Weathered red brick","Rusty metal","Deep brick shadow","Dark blue glass","Aged wood","Warm illuminated window","Red neon","Black rubber"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Arch pier -1 \(1 primitives\), Arch pier 1 \(1 primitives\), Arch stone footing -1 \(1 primitives\), Arch stone footing 1 \(1 primitives\), Arch voussoir 00 \(1 primitives\). Top materials by primitive count: Blackened steel \(185\), Worn concrete \(162\), Weathered red brick \(46\), Rusty metal \(35\), Deep brick shadow \(28\). Merge enough groups to save at least 362 draw calls.
- Original finding index: 0

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-8.5`
- Limit: `0.5`
- Targets: `{"nodeNames":["world"]}`
- Finding:
> The scene bottom is 8.5 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+8.5 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 1

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `9 node(s); 843.75 / 1038.15 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[-7,2,3.9]`
- Targets: `{"nodeNames":["Building shell -1","Building shell 1","Left photo-projected brick facade","Right photo-projected brick facade","Upper parapet -1","Upper parapet 1","Left raised sidewalk","Right raised sidewalk","Rooftop water tank"],"materialNames":["Deep brick shadow","Left photo-projected brick facade photo texture","Right photo-projected brick facade photo texture","Weathered red brick","Worn concrete","Blackened steel"]}`
- Finding:
> Found 9 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side. Affected nodes \(up to 5\): Building shell -1: 100% exposed \(324 / 324 m²\), node center \[-7, 2, 3.9\], sample points \[-7.6, -1, 5.2\], \[-7.6, 5, 2.6\], \[-6.4, -1, 2.6\], \[-6.4, 5, 5.2\], \[-7.2, -1, 0\]; Building shell 1: 100% exposed \(324 / 324 m²\), node center \[7, 2, 3.9\], sample points \[6.4, -1, 5.2\], \[6.4, 5, 2.6\], \[7.6, -1, 2.6\], \[7.6, 5, 5.2\], \[6.8, -1, 0\]; Left photo-projected brick facade: 100% exposed \(72.5 / 72.5 m²\), node center \[-6.55, 1.8, 3.78\], sample points \[-6.55, 3.47, 2.57\], \[-6.55, 0.13, 4.98\]; Right photo-projected brick facade: 100% exposed \(72.5 / 72.5 m²\), node center \[6.55, 1.8, 3.78\], sample points \[6.55, 0.13, 2.57\], \[6.55, 3.47, 4.98\]; Upper parapet -1: 20% exposed \(12.6 / 63 m²\), node center \[-7, 2, 7.85\], sample points \[-7.7, -1, 7.91\], \[-7.7, 5, 7.79\], \[-6.3, -1, 7.79\], \[-6.3, 5, 7.91\].
- Original finding index: 2

### [ERROR] `L4_NAVMESH_EMPTY`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `462`
- Limit: `> 0 connected polygons`
- Finding:
> No connected navigation mesh remains for the configured agent.
- Suggested fix:
> Widen passages, raise low ceilings, and check floor orientation.
- Original finding index: 3

### [WARN] `L1_TEXTURE_NPOT`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `power-of-two texture dimensions`
- Targets: `{"textureNames":["Texture 3 1024x768"]}`
- Finding:
> Some textures are not power-of-two; compressed GPU formats and mipmaps may be limited or padded.
- Suggested fix:
> Resize to the next power of two when the engine/compression pipeline requires it.
- Original finding index: 4

### [WARN] `L1_ORPHAN_RESOURCE`

- Layer: `L1`
- Agent: `—`
- Measured: `20`
- Limit: `0`
- Targets: `{"nodeNames":["mesh[488] Tied garbage sack","mesh[489] Tied garbage sack_1","mesh[490] Tied garbage sack_2","mesh[510] Shallow reflective puddle","mesh[511] Shallow reflective puddle_1","mesh[512] Shallow reflective puddle_2","mesh[514] Scattered paper","mesh[515] Scattered paper_1","mesh[516] Scattered paper_2","mesh[520] Tank support leg"],"materialNames":[],"textureNames":[],"resourceNames":["mesh[488] Tied garbage sack","mesh[489] Tied garbage sack_1","mesh[490] Tied garbage sack_2","mesh[510] Shallow reflective puddle","mesh[511] Shallow reflective puddle_1","mesh[512] Shallow reflective puddle_2","mesh[514] Scattered paper","mesh[515] Scattered paper_1","mesh[516] Scattered paper_2","mesh[520] Tank support leg","accessor[493] (unnamed accessor)","accessor[494] (unnamed accessor)","accessor[495] (unnamed accessor)","accessor[516] (unnamed accessor)","accessor[517] (unnamed accessor)","accessor[518] (unnamed accessor)","accessor[520] (unnamed accessor)","accessor[521] (unnamed accessor)","accessor[522] (unnamed accessor)","accessor[527] (unnamed accessor)"]}`
- Finding:
> Found 10 unused mesh\(es\), 0 unused material\(s\), 0 unused texture\(s\) and 10 unused accessor\(s\) outside the active scene graph.
- Suggested fix:
> Run a prune pass before shipping; orphan resources inflate download size and GPU upload.
- Original finding index: 5

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 6
