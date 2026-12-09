# Walkcheck repair report

- Verdict: REJECT
- Source: `neon_alley_3d.glb`
- Source SHA-256: `8f0a91b401ecbd7a2a88f3b3fa0820e63ad2d306ab43cb2a098096fa871ad517`
- Analysis input limit (MiB): 256
- Asset type: `outdoor`
- Policy profile: Playable level (`playable-level`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 2702
- Draw calls: 126
- Estimated VRAM (MiB): 2.02
- Walkable area (%): 0
- Floor openings: 0
- Navigation mesh polygons: 0
- Largest texture (px): 1672
- Scene bounds size (m): `[16.5,12,11.11]`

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
- Input triangles: 2438

## Findings (6)

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-5`
- Limit: `0.5`
- Targets: `{"nodeNames":["world"]}`
- Finding:
> The scene bottom is 5 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+5 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 0

### [ERROR] `L3_SINGLE_SIDED_WALLS`

- Layer: `L3`
- Agent: `—`
- Measured: `2 node(s); 156.8 / 156.8 m² sampled open`
- Limit: `< 10% reverse-side rays entering open space for each node`
- Position (meters): `[-7.45,1.1,1.65]`
- Targets: `{"nodeNames":["Left brick wall mass","Right brick wall mass"],"materialNames":["material"]}`
- Finding:
> Found 2 large vertical single-sided mesh node\(s\) with open space behind their reverse faces.
- Suggested fix:
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side. Affected nodes \(up to 5\): Left brick wall mass: 100% exposed \(78.4 / 78.4 m²\), node center \[-7.45, 1.1, 1.65\], sample points \[-8.25, -0.23, 2.2\], \[-8.25, 2.43, 1.1\], \[-6.65, -0.23, 1.1\], \[-6.65, 2.43, 2.2\], \[-7.72, -0.23, 0\]; Right brick wall mass: 100% exposed \(78.4 / 78.4 m²\), node center \[7.45, 1.1, 1.65\], sample points \[6.65, -0.23, 2.2\], \[6.65, 2.43, 1.1\], \[8.25, -0.23, 1.1\], \[8.25, 2.43, 2.2\], \[7.18, -0.23, 0\].
- Original finding index: 1

### [ERROR] `L4_NAVMESH_EMPTY`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `347`
- Limit: `> 0 connected polygons`
- Finding:
> No connected navigation mesh remains for the configured agent.
- Suggested fix:
> Widen passages, raise low ceilings, and check floor orientation.
- Original finding index: 2

### [WARN] `L1_TEXTURE_NPOT`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `power-of-two texture dimensions`
- Targets: `{"textureNames":["Texture 1 1672x941"]}`
- Finding:
> Some textures are not power-of-two; compressed GPU formats and mipmaps may be limited or padded.
- Suggested fix:
> Resize to the next power of two when the engine/compression pipeline requires it.
- Original finding index: 3

### [WARN] `L1_ORPHAN_RESOURCE`

- Layer: `L1`
- Agent: `—`
- Measured: `2`
- Limit: `0`
- Targets: `{"nodeNames":["mesh[125] Trash bag"],"materialNames":[],"textureNames":[],"resourceNames":["mesh[125] Trash bag","accessor[133] (unnamed accessor)"]}`
- Finding:
> Found 1 unused mesh\(es\), 0 unused material\(s\), 0 unused texture\(s\) and 1 unused accessor\(s\) outside the active scene graph.
- Suggested fix:
> Run a prune pass before shipping; orphan resources inflate download size and GPU upload.
- Original finding index: 4

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `22`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 5
