# Walkcheck repair report

- Verdict: REJECT
- Source: `07_null.gltf`
- Source SHA-256: `74234e98afe7498fb5daf1f36ac2d78acc339464f950703b8c019892f982b90b`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: smogport-slot-50x50 (`smogport-slot-50x50`)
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

### [ERROR] `L0_GLTF_INVALID_JSON`

- Layer: `L0`
- Agent: `—`
- Measured: `4`
- Limit: `JSON object root`
- Finding:
> The .gltf JSON root must be an object.
- Suggested fix:
> Fix the JSON structure and re-export.
- Original finding index: 0
