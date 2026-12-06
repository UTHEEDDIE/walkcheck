# Gatekeeper report: sellers_mansion.glb

- Verdict: **REJECT**
- Profile: `playable-interior` (Playable interior)
- Layers: L0
- Source SHA-256: 11eedbd482b3488490afc0d116b5e5c696d0a1d91123d2d64ffa2af16c57c5ac

## Findings

### ERROR L0_TEXTURE_BYTES_LIMIT

A texture exceeds the 33554432-byte safety limit.

Fix: Downscale or recompress the listed texture; the measured field contains the actual byte size when the resource was read.

