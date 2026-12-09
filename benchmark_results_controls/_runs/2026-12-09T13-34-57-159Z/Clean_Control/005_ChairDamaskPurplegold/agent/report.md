# Walkcheck repair report

- Verdict: WARN
- Source: `ChairDamaskPurplegold.glb`
- Source SHA-256: `9862ff753f25ca6738bf5924afbfde01b794fae73db3f94bcd8cdc7cc570d9bb`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Reference PBR control (`reference-pbr`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 9984
- Draw calls: 11
- Estimated VRAM (MiB): 3.31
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
- Measured: `9`
- Limit: `valid glTF 2.0 structure`
- Finding:
> Material requires a tangent space but the mesh primitive does not provide it. Runtime-generated tangent space may be non-portable across implementations. \(repeated 9 times\).
- Suggested fix:
> Review up to five affected glTF JSON paths: /meshes/0/primitives/0/material, /meshes/2/primitives/0/material, /meshes/3/primitives/0/material, /meshes/4/primitives/0/material, /meshes/5/primitives/0/material.
- Original finding index: 0
