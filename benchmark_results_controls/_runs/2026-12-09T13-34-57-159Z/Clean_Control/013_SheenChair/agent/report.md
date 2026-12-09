# Walkcheck repair report

- Verdict: WARN
- Source: `SheenChair.glb`
- Source SHA-256: `f0af2a2b102d28d540236306ae19f8fb36842df76bd38cf76f063f9bd2853399`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Reference PBR control (`reference-pbr`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 39936
- Draw calls: 4
- Estimated VRAM (MiB): 4.74
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 1024
- Scene bounds size (m): `[0.83,0.69,0.57]`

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
