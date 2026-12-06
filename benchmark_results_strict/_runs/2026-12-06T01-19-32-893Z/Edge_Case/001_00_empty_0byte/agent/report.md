# Gatekeeper report: 00_empty_0byte.glb

- Verdict: **REJECT**
- Profile: `smogport-slot-50x50` (Smogport city slot 50 x 50 m)
- Layers: L0
- Source SHA-256: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855

## Findings

### ERROR L0_GLB_INVALID_HEADER

The GLB header is invalid (0 bytes). An empty, truncated or non-GLB file has no parseable glTF JSON chunk.

Fix: Export the file again as GLB 2.0.

