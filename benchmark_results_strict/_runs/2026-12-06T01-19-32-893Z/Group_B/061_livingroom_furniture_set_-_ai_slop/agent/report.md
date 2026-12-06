# Gatekeeper report: livingroom_furniture_set_-_ai_slop.glb

- Verdict: **REJECT**
- Profile: `smogport-slot-50x50` (Smogport city slot 50 x 50 m)
- Layers: L0
- Source SHA-256: edf9b5d22c9ba7035696f5ace37094beb5054f217cd6c1e947eeb9fe444e031e

## Findings

### ERROR GLTF_MESH_PRIMITIVE_NO_TANGENT_SPACE

Material requires a tangent space but the mesh primitive does not provide it and the material does not contain a normal map to generate it.

Fix: Open /meshes/0/primitives/0/material in the glTF JSON and review this validator finding.

