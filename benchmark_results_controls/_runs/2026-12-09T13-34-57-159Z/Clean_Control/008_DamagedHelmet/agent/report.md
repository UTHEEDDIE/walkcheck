# Walkcheck repair report

- Verdict: WARN
- Source: `DamagedHelmet.glb`
- Source SHA-256: `a1e3b04de97b11de564ce6e53b95f02954a297f0008183ac63a4f5974f6b32d8`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Reference PBR control (`reference-pbr`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 15452
- Draw calls: 1
- Estimated VRAM (MiB): 27.13
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 2048
- Scene bounds size (m): `[1.89,1.8,2]`

## Profile limits

- Triangle budget: `1000000`
- Draw-call budget: `128`
- VRAM budget (MiB): `256`
- Maximum texture size (px): `4096`
- Maximum dimensions (m): `[50,50,50]`

## Findings (1)

### [WARN] `GLTF_MESH_PRIMITIVE_GENERATED_TANGENT_SPACE`

- Layer: `L0`
- Agent: `—`
- Measured: `MESH_PRIMITIVE_GENERATED_TANGENT_SPACE`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Material requires a tangent space but the mesh primitive does not provide it. Runtime-generated tangent space may be non-portable across implementations.
- Suggested fix:
> Open /meshes/0/primitives/0/material in the glTF JSON and review this validator finding.
- Original finding index: 0
