# Walkcheck repair report

- Verdict: REJECT
- Source: `01_malformed_text.glb`
- Source SHA-256: `07f523f6886dc5acada43742a7a069b4cc02ea07d72487d82752c263c5fffd16`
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

### [ERROR] `L0_GLB_INVALID_HEADER`

- Layer: `L0`
- Agent: `—`
- Measured: `22`
- Limit: `>= 20 bytes and magic "glTF" version 2`
- Finding:
> The GLB header is invalid \(22 bytes\). An empty, truncated or non-GLB file has no parseable glTF JSON chunk.
- Suggested fix:
> Export the file again as GLB 2.0.
- Original finding index: 0
