# Walkcheck repair report

- Verdict: WARN
- Source: `BarramundiFish.glb`
- Source SHA-256: `ecc3bafb6b00f2c8b810863c388e3768a7b7ea0d0335e8cb8c574c266e571f4a`
- Analysis input limit (MiB): 256
- Asset type: `prop`
- Policy profile: Reference PBR control (`reference-pbr`)
- Checks performed: `L0, L1, L2`

## Metrics

- Triangles: 3864
- Draw calls: 1
- Estimated VRAM (MiB): 16.08
- Walkable area (%): —
- Floor openings: —
- Navigation mesh polygons: —
- Largest texture (px): 2048
- Scene bounds size (m): `[0.14,0.29,0.64]`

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
- Measured: `3184.5191`
- Limit: `px per meter`
- Targets: `{"textureNames":["Texture 1 2048x2048","Texture 2 2048x2048","Texture 3 2048x2048"]}`
- Finding:
> A 2048px texture is used on a 0.64m object; texel density is likely wasted.
- Suggested fix:
> Use a smaller texture for small props, or split the texture budget toward the actual gameplay footprint.
- Original finding index: 0
