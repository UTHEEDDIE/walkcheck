# Walkcheck repair report

- Verdict: REJECT
- Source: `building.glb`
- Source SHA-256: `bb3b94c2cfbf176b19c957b3fcf747194a1c7f09c88c6100cf914b452d14fb86`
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
- Measured: `MESH_PRIMITIVE_NO_TANGENT_SPACE`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Material requires a tangent space but the mesh primitive does not provide it and the material does not contain a normal map to generate it.
- Suggested fix:
> Open /meshes/1/primitives/0/material in the glTF JSON and review this validator finding.
- Original finding index: 0
