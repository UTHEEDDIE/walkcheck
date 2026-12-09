# Walkcheck repair report

- Verdict: WARN
- Source: `ToyCar.glb`
- Source SHA-256: `01a60862de55cd4b9f3acfab0b0def86451800f9c42467fcd61052c16cb9838c`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Reference PBR control (`reference-pbr`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 108936
- Draw calls: 3
- Estimated VRAM (MiB): 12.14
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 1024
- Scene bounds size (m): `[0.07,0.03,0.07]`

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
- Measured: `2`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Material requires a tangent space but the mesh primitive does not provide it. Runtime-generated tangent space may be non-portable across implementations. \(repeated 2 times\).
- Suggested fix:
> Review up to five affected glTF JSON paths: /meshes/0/primitives/0/material, /meshes/1/primitives/0/material.
- Original finding index: 0
