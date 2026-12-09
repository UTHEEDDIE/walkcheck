# Walkcheck repair report

- Verdict: WARN
- Source: `Avocado.glb`
- Source SHA-256: `ccc9c3ce56423720b09399c2351537207cd5a65f859f9e6e2f30922762f3abd4`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Reference PBR control (`reference-pbr`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 682
- Draw calls: 1
- Estimated VRAM (MiB): 15.98
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 2048
- Scene bounds size (m): `[0.04,0.06,0.03]`

## Profile limits

- Triangle budget: `1000000`
- Draw-call budget: `128`
- VRAM budget (MiB): `256`
- Maximum texture size (px): `4096`
- Maximum dimensions (m): `[50,50,50]`

## Findings (1)

### [WARN] `L1_TEXEL_DENSITY`

- Layer: `L1`
- Agent: `—`
- Measured: `32561.7927`
- Limit: `px per meter`
- Targets: `{"textureNames":["Texture 1 2048x2048","Texture 2 2048x2048","Texture 3 2048x2048"]}`
- Finding:
> A 2048px texture is used on a 0.06m object; texel density is likely wasted.
- Suggested fix:
> Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.
- Original finding index: 0
