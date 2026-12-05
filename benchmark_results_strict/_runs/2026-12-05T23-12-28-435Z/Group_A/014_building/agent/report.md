# Gatekeeper report: building.glb

- Verdict: **REJECT**
- Profile: `smogport-slot-50x50` (Smogport city slot 50 x 50 m)
- Layers: L0
- Source SHA-256: bb3b94c2cfbf176b19c957b3fcf747194a1c7f09c88c6100cf914b452d14fb86

## Findings

### ERROR GLTF_MESH_PRIMITIVE_NO_TANGENT_SPACE

Material requires a tangent space but the mesh primitive does not provide it and the material does not contain a normal map to generate it.

Fix: Open /meshes/1/primitives/0/material in the glTF JSON and review this validator finding.

### INFO GLTF_NODE_EMPTY

Empty node encountered.

Fix: Open /nodes/4 in the glTF JSON and review this validator finding.

