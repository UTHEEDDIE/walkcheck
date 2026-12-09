# Walkcheck repair report

- Verdict: WARN
- Source: `GlamVelvetSofa.glb`
- Source SHA-256: `67202c74a1a33377771f162dc7fad612a6c9bd51ee15124c488e9851d9ac5266`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Reference PBR control (`reference-pbr`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 4196
- Draw calls: 3
- Estimated VRAM (MiB): 2.78
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 1024
- Scene bounds size (m): `[2.19,0.79,1.02]`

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
> Open /meshes/1/primitives/0/material in the glTF JSON and review this validator finding.
- Original finding index: 0
