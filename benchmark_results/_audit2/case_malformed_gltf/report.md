# Walkcheck repair report

- Verdict: REJECT
- Source: `08_malformed.gltf`
- Source SHA-256: `638e61c69b53de1e6a1f2f6a5dc9594dd886d61a8abcc2ac085487ba31cecf3f`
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
- Measured: `9`
- Limit: `valid JSON object`
- Finding:
> The .gltf JSON could not be parsed: Unexpected end of JSON input
- Suggested fix:
> Open the .gltf in a JSON editor and fix the syntax before re-exporting.
- Original finding index: 0
