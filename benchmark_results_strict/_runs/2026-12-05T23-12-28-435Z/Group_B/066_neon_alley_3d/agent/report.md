# Walkcheck repair report

- Verdict: REJECT
- Source: `neon_alley_3d.glb`
- Source SHA-256: `8f0a91b401ecbd7a2a88f3b3fa0820e63ad2d306ab43cb2a098096fa871ad517`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 2702
- Draw calls: 126
- Estimated VRAM (MiB): 2.02
- Walkable area (%): 19.57
- Floor openings: 0
- Navigation mesh polygons: 14
- Largest texture (px): 1672
- Scene bounds size (m): `[16.5,12,11.11]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 19.57
- Navigation mesh polygons: 14
- Input triangles: 2438

## Findings (16)

### [ERROR] `L1_DRAW_CALL_BUDGET`

- Layer: `L1`
- Agent: `—`
- Measured: `126`
- Limit: `80`
- Targets: `{"nodeNames":["Dumpster body -1","Dumpster body 1","Dumpster lid -1","Dumpster lid 1","Dumpster wheel -1 -0.9"],"materialNames":["material","Original alley image"]}`
- Finding:
> Draw calls exceed the profile budget.
- Suggested fix:
> Merge primitives on the listed nodes and materials. Top nodes: Dumpster body -1 \(1 primitives\), Dumpster body 1 \(1 primitives\), Dumpster lid -1 \(1 primitives\), Dumpster lid 1 \(1 primitives\), Dumpster wheel -1 -0.9 \(1 primitives\). Top materials by primitive count: material \(125\), Original alley image \(1\). Merge enough groups to save at least 46 draw calls.
- Original finding index: 0

### [ERROR] `L2_GROUND_ALIGNMENT`

- Layer: `L2`
- Agent: `—`
- Measured: `-5`
- Limit: `0.25`
- Targets: `{"nodeNames":["world"]}`
- Finding:
> The scene bottom is 5 m below Y = 0.
- Suggested fix:
> Suggested root offset: translate root by \+5 m on Y. If this is an intentional basement, keep the entrance at Y = 0 and document the below-ground volume.
- Original finding index: 1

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
> Add thickness or a back face, enable double-sided rendering where appropriate, or confirm that the surface should be visible from only one side.
>
> Affected nodes \(up to 5\): Left brick wall mass: 100% exposed \(78.4 / 78.4 m²\), node center \[-7.45, 1.1, 1.65\], sample points \[-8.25, -0.23, 2.2\], \[-8.25, 2.43, 1.1\], \[-6.65, -0.23, 1.1\], \[-6.65, 2.43, 2.2\], \[-7.72, -0.23, 0\]; Right brick wall mass: 100% exposed \(78.4 / 78.4 m²\), node center \[7.45, 1.1, 1.65\], sample points \[6.65, -0.23, 2.2\], \[6.65, 2.43, 1.1\], \[8.25, -0.23, 1.1\], \[8.25, 2.43, 2.2\], \[7.18, -0.23, 0\].
- Original finding index: 2

### [ERROR] `L4_TAGS_MISSING`

- Layer: `L4`
- Agent: `—`
- Measured: `0 SPAWN, 0 ZONE`
- Limit: `at least one SPAWN_ and one ZONE_ node`
- Position (meters): `[-7.35,5.100000000000001,2.340000057220459]`
- Targets: `{"nodeNames":["world","Original image backdrop","Wet asphalt base"]}`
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
- Measured: `11.33`
- Limit: `12`
- Position (meters): `[-7.35,5.100000000000001,1.6800000572204596]`
- Finding:
> The total agent-valid navmesh area is only 11.33 m², below the profile minimum of 12 m².
- Suggested fix:
> A high connected percentage on a tiny surface \(a car roof, shelf or 1–2 m AI building\) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.
- Original finding index: 6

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
- Original finding index: 7

### [WARN] `L1_ORPHAN_RESOURCE`

- Layer: `L1`
- Agent: `—`
- Measured: `1`
- Limit: `0`
- Targets: `{"nodeNames":["mesh[125] Trash bag"],"materialNames":[],"textureNames":[]}`
- Finding:
> Found 1 unused mesh\(es\), 0 unused material\(s\) and 0 unused texture\(s\) outside the active scene graph.
- Suggested fix:
> Run a prune pass before shipping; orphan resources inflate download size and GPU upload.
- Original finding index: 8

### [WARN] `L4_SMALL_GEOMETRY_CULLED`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `22`
- Limit: `unculled small geometry instances`
- Finding:
> Some small meshes were excluded from the navigation mesh by profile size thresholds.
- Suggested fix:
> Review the filtered-instance metric; include important blockers or lower the geometry thresholds.
- Original finding index: 9

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 7.92 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[7.47,5.1,1.9]`
- Targets: `{"nodeNames":["Trash bag"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 7.92 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 10

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 7.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-7.47,5.1,1.88]`
- Targets: `{"nodeNames":["Platform support -1 3.25 -1.35"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 7.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 11

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `2 edge(s); 6 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[4.94,0.5,0.99]`
- Targets: `{"nodeNames":["Manhole center"]}`
- Finding:
> Found 2 unguarded edge segment\(s\) on an elevated walkable surface, 6 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 12

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 4.44 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-5.99,0.67,1.24]`
- Targets: `{"nodeNames":["Massive brick arch"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 4.44 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 13

### [WARN] `L3_FLOOR_EDGE`

- Layer: `L3`
- Agent: `pedestrian`
- Measured: `1 edge(s); 1.8 m total`
- Limit: `continuous edge with a protective barrier`
- Position (meters): `[-3.87,0.32,0.78]`
- Targets: `{"nodeNames":["Railing baluster -1 3.25 -1.30"]}`
- Finding:
> Found 1 unguarded edge segment\(s\) on an elevated walkable surface, 1.8 m total.
- Suggested fix:
> Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.
- Original finding index: 14

### [WARN] `L4_DISCONNECTED_ISLANDS`

- Layer: `L4`
- Agent: `pedestrian`
- Measured: `6`
- Limit: `1 connected walkable component`
- Position (meters): `[-7.409999999999999,0.4000000000000005,1.6200000572204591]`
- Targets: `{"nodeNames":["world","Original image backdrop","Wet asphalt base"]}`
- Finding:
> The agent-valid navigation mesh contains multiple disconnected walkable islands.
- Suggested fix:
> Check door openings, floor continuity, and whether separate areas should be connected.
>
> Nearest component centers: \[-7.41, 0.4, 1.62\] \(1.81 m²\) and \[-5.25, 0.67, 0.75\] \(1.58 m²\), approximately 2.35 m apart
- Original finding index: 15
