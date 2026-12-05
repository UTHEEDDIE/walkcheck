# Walkcheck repair report

- Verdict: REJECT
- Source: `lowpoly_city_street_pack_buildings_stylized.glb`
- Source SHA-256: `9cfab0b4f8c90803a37a6a7771730e9c40638bb95b259fc67fe9b55d98368704`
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

### [ERROR] `GLTF_NODE_MATRIX_NON_TRS`

- Layer: `L0`
- Agent: `—`
- Measured: `NODE_MATRIX_NON_TRS`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Matrix must be decomposable to TRS.
- Suggested fix:
> Open /nodes/342/matrix in the glTF JSON and review this validator finding.
- Original finding index: 0
