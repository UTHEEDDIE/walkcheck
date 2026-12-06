# Walkcheck repair report

- Verdict: REJECT
- Source: `neon_alley_3d_detailed.glb`
- Source SHA-256: `1f64fe259926d8ef77cb75923c865a6a7e08cfce3c060d22981e1df02ca730e7`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 8106
- Draw calls: 512
- Estimated VRAM (MiB): 3.72
- Walkable area (%): 29.01
- Floor openings: 0
- Navigation mesh polygons: 16
- Largest texture (px): 1024
- Scene bounds size (m): `[16.5,21,9.49]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 29.01
- Navigation mesh polygons: 16
- Input triangles: 8082

## Findings (16)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `512`
- Limit: `80`
- Targets: `{"nodeNames":["Arch pier -1","Arch pier 1","Arch stone footing -1","Arch stone footing 1","Arch voussoir 00"],"materialNames":["Blackened steel","Worn concrete","Weathered red brick","Rusty metal","Deep brick shadow","Dark blue glass","Aged wood","Warm illuminated window","Red neon","Black rubber"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Arch pier -1 \(1 primitives\), Arch pier 1 \(1 primitives\), Arch stone footing -1 \(1 primitives\), Arch stone footing 1 \(1 primitives\), Arch voussoir 00 \(1 primitives\). Top materials by primitive count: Blackened steel \(185\), Worn concrete \(162\), Weathered red brick \(46\), Rusty metal \(35\), Deep brick shadow \(28\). Merge enough groups to save at least 432 draw calls.
- Original finding index: 0

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-8.5`
- Limit: `0.25`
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
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Building shell -1: 100% exposed \(324 / 324 m²\), node center \[-7, 2, 3.9\], sample points \[-7.6, -1, 5.2\], \[-7.6, 5, 2.6\], \[-6.4, -1, 2.6\], \[-6.4, 5, 5.2\], \[-7.2, -1, 0\]; Building shell 1: 100% exposed \(324 / 324 m²\), node center \[7, 2, 3.9\], sample points \[6.4, -1, 5.2\], \[6.4, 5, 2.6\], \[7.6, -1, 2.6\], \[7.6, 5, 5.2\], \[6.8, -1, 0\]; Left photo-projected brick facade: 100% exposed \(72.5 / 72.5 m²\), node center \[-6.55, 1.8, 3.78\], sample points \[-6.55, 3.47, 2.57\], \[-6.55, 0.13, 4.98\]; Right photo-projected brick facade: 100% exposed \(72.5 / 72.5 m²\), node center \[6.55, 1.8, 3.78\], sample points \[6.55, 0.13, 2.57\], \[6.55, 3.47, 4.98\]; Upper parapet -1: 20% exposed \(12.6 / 63 m²\), node center \[-7, 2, 7.85\], sample points \[-7.7, -1, 7.91\], \[-7.7, 5, 7.79\], \[-6.3, -1, 7.79\], \[-6.3, 5, 7.91\].
- Original finding index: 2

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-6.99,11.100000000000001,6.684999986886979]`
- Targets: `{"nodeNames":["world","Left photo-projected brick facade","Right photo-projected brick facade"]}`
- Finding:
> The scene does not contain the full set of explicit spawn and zone markers.
- Suggested fix:
> Add SPAWN\_ and ZONE\_ nodes at gameplay locations to check reachability.
- Original finding index: 3

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix SPAWN\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with SPAWN\_.
- Original finding index: 4

### [ERROR] `L4_REQUIRED_NODES_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0`
- Limit: `1`
- Finding:
> The scene has 0 node\(s\) with prefix ZONE\_; the profile requires at least 1.
- Suggested fix:
> Add at least 1 node\(s\) whose names start with ZONE\_.
- Original finding index: 5

### [ERROR] `L4_WALKABLE_AREA_LOW`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `8.94`
- Limit: `12`
- Position (meters): `[-6.99,11.100000000000001,3.9849999868869848]`
- Finding:
> The total agent-valid navmesh area is only 8.94 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 6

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
- Original finding index: 7

### [WARN] `L1_ORPHAN_RESOURCE`

- Layer: `L1`
- Agent: `—`
- Measured: `10`
- Limit: `0`
- Targets: `{"nodeNames":["mesh[488] Tied garbage sack","mesh[489] Tied garbage sack_1","mesh[490] Tied garbage sack_2","mesh[510] Shallow reflective puddle","mesh[511] Shallow reflective puddle_1","mesh[512] Shallow reflective puddle_2","mesh[514] Scattered paper","mesh[515] Scattered paper_1","mesh[516] Scattered paper_2","mesh[520] Tank support leg"],"materialNames":[],"textureNames":[]}`
- Finding:
> Found 10 unused mesh\(es\), 0 unused material\(s\) and 0 unused texture\(s\) outside the active scene graph.
- Suggested fix:
> Run a prune pass before shipping; orphan resources inflate download size and GPU upload.
- Original finding index: 8

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `2`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 19.32 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[3.72,9.3,6.2]`
- Targets: `{"nodeNames":["Tank support leg"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 19.32 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 17.4 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-7.05,11,4.24]`
- Targets: `{"nodeNames":["Crate slat -1 1 -0.25"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 17.4 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 4.2 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-7.8,-4.57,2.34]`
- Targets: `{"nodeNames":["Curb block -1 -7.0"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 4.2 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 4.08 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[7.78,-4.57,2.31]`
- Targets: `{"nodeNames":["Escape railing upright -1 1 -0.29"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 4.08 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 13

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 3.12 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-4.65,-2.12,0.8]`
- Targets: `{"nodeNames":["Window jamb -1 0 1 0.43"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 3.12 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 14

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `6`
- Limit: `1 connected walkable component`
- Position (meters): `[-7.05,-4.476190476190475,1.6449999868869778]`
- Targets: `{"nodeNames":["world","Left photo-projected brick facade","Right photo-projected brick facade"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-7.05, -4.48, 1.64\] \(0.6 m²\) and \[-4.62, -2.1, 1.06\] \(1.1 m²\), approximately 3.45 m apart
- Original finding index: 15
