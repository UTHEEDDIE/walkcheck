# Gatekeeper report: destroyed_cars.glb

- Verdict: **REJECT**
- Profile: `smogport-slot-50x50` (Smogport city slot 50 x 50 m)
- Layers: L0
- Source SHA-256: dd5a11f7a83960e550426e13c7113b29c8ccc0b171f1c24eb7fa5059d2f23239

## Findings

### ERROR L0_TEXTURE_BYTES_LIMIT

A texture exceeds the 33554432-byte safety limit.

Fix: Downscale or recompress the listed texture; the measured field contains the actual byte size when the resource was read.

