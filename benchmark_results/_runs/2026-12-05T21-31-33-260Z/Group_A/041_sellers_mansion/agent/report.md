# Walkcheck repair report

- Verdict: REJECT
- Source: `sellers_mansion.glb`
- Source SHA-256: `11eedbd482b3488490afc0d116b5e5c696d0a1d91123d2d64ffa2af16c57c5ac`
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

### [ERROR] `L0_TEXTURE_BYTES_LIMIT`

- Layer: `L0`
- Agent: `—`
- Measured: `34103375`
- Limit: `33554432`
- Finding:
> A texture exceeds the 33554432-byte safety limit.
- Suggested fix:
> Downscale or recompress the listed texture; the measured field contains the actual byte size when the resource was read.
- Original finding index: 0
