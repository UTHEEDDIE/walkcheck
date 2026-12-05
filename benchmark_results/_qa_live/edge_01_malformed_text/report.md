# Gatekeeper report: 01_malformed_text.glb

- Verdict: **REJECT**
- Profile: `playable-interior` (Playable interior)
- Layers: L0
- Source SHA-256: 07f523f6886dc5acada43742a7a069b4cc02ea07d72487d82752c263c5fffd16

## Findings

### ERROR L0_GLB_INVALID_HEADER

The GLB header is invalid (22 bytes). An empty, truncated or non-GLB file has no parseable glTF JSON chunk.

Fix: Export the file again as GLB 2.0.

