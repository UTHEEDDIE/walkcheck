# Gatekeeper report: vandalized_car.glb

- Verdict: **REJECT**
- Profile: `smogport-slot-50x50` (Smogport city slot 50 x 50 m)
- Layers: L0
- Source SHA-256: f22a81fb2d3c33b7624749c9dc4cab83689dea49fcfaf05ce17d5f5887469116

## Findings

### ERROR L0_TEXTURE_BYTES_LIMIT

A texture exceeds the 33554432-byte safety limit.

Fix: Downscale or recompress the listed texture; the measured field contains the actual byte size when the resource was read.

