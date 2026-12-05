# Walkcheck repair report

- Verdict: REJECT
- Source: `city.glb`
- Source SHA-256: `98a8ec73f7100a5f289951254231892fbde353e137eb21d767c5b2ebcdacaa1f`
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

### [ERROR] `GLTF_ANIMATION_SAMPLER_ACCESSOR_WITH_BYTESTRIDE`

- Layer: `L0`
- Agent: `—`
- Measured: `64`
- Limit: `valid glTF 2.0 structure`
- Finding:
> bufferView.byteStride must not be defined for buffer views used by animation sampler accessors. \(repeated 64 times\).
- Suggested fix:
> Review up to five affected glTF JSON paths: /animations/0/samplers/0/output, /animations/0/samplers/1/output, /animations/0/samplers/2/output, /animations/0/samplers/3/output, /animations/0/samplers/4/output.
- Original finding index: 0
