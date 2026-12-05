# Walkcheck repair report

- Verdict: REJECT
- Source: `04_big_texture.glb`
- Source SHA-256: `b5771e5f4832edf7b7e6a19b2f71bd296727b0a0e3281c2eeb07e73168e29275`
- Analysis input limit (MiB): 256
- Asset type: `generic`
- Policy profile: Smogport city slot 50 x 50 m (`smogport-slot-50x50`)
- Checks performed: `L0, L1, L2, L3, L4`

## Metrics

- Triangles: 86
- Draw calls: 1
- Estimated VRAM (MiB): 21.28
- Walkable area (%): 100
- Floor openings: 0
- Navigation mesh polygons: 10
- Largest texture (px): 4096
- Scene bounds size (m): `[8,2.5,4]`

## Profile limits

- Triangle budget: `150000`
- Draw-call budget: `80`
- VRAM budget (MiB): `48`
- Maximum texture size (px): `2048`
- Maximum dimensions (m): `[50,30,50]`

## Navigation agents

### Pedestrian (`pedestrian`)

- Type: `pedestrian`
- Walkable area (%): 100
- Navigation mesh polygons: 10
- Input triangles: 86

## Findings (1)

### [ERROR] `L1_TEXTURE_SIZE`

- Layer: `L1`
- Agent: `—`
- Measured: `4096`
- Limit: `2048`
- Targets: `{"textureNames":["AI_4k [texture 0] 4096x4096 85.12 MiB"]}`
- Finding:
> A texture exceeds the maximum size allowed by the profile.
- Suggested fix:
> Resize or re-export the texture within the profile limit.
>
> Texture breakdown \(RGBA8 plus mip levels; effective VRAM mode: compressed-engine, 4:1 approximation\):
> - AI\_4k \[texture 0\], 4096×4096: 85.12 MiB raw RGBA8; about 21.28 MiB effective
- Original finding index: 0
