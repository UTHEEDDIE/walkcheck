# Walkcheck repair report

- Verdict: WARN
- Source: `AntiqueCamera.glb`
- Source SHA-256: `ae89695479ad997f09ebea8060a5ad01312ad8fe7ffb92f73b4e895109feecd2`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Reference PBR control (`reference-pbr`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 20066
- Draw calls: 2
- Estimated VRAM (MiB): 32.68
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 2048
- Scene bounds size (m): `[2.6,7.21,3.39]`

## Profile limits

- Triangle budget: `1000000`
- Draw-call budget: `128`
- VRAM budget (MiB): `256`
- Maximum texture size (px): `4096`
- Maximum dimensions (m): `[50,50,50]`

## Findings (2)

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

### [WARN] `L2_DEGENERATE_TRIANGLES`

- Layer: `L2`
- Agent: `—`
- Measured: `8`
- Limit: `0`
- Targets: `{"nodeNames":["camera","tripod"]}`
- Finding:
> Found 8 zero-area or non-finite triangle\(s\) across 2 mesh node\(s\).
- Suggested fix:
> Remove degenerate faces and duplicate vertices before export; they waste triangles and can break normals/tangents.
- Original finding index: 1
