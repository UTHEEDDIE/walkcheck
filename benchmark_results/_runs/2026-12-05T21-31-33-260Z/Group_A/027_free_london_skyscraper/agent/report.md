# Walkcheck repair report

- Verdict: REJECT
- Source: `free_london_skyscraper.glb`
- Source SHA-256: `f873b1447db97dd3029a3b4588318f60157f3c22152a2c0561399ca326bff4a2`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0`

## Metrics

- Triangles: —
- Draw calls: —
- Estimated VRAM (MiB): —
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): —
- Scene bounds size (m): —

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Findings (1)

### [ERROR] `GLTF_MESH_PRIMITIVE_NO_TANGENT_SPACE`

- Layer: `L0`
- Agent: `—`
- Measured: `4`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Material requires a tangent space but the mesh primitive does not provide it and the material does not contain a normal map to generate it. \(repeated 4 times\).
- Suggested fix:
> Review up to five affected glTF JSON paths: /meshes/44/primitives/0/material, /meshes/45/primitives/0/material, /meshes/46/primitives/0/material, /meshes/50/primitives/0/material.
- Original finding index: 0
