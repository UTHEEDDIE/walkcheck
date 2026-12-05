# Gatekeeper report: free_london_skyscraper.glb

- Verdict: **REJECT**
- Profile: `smogport-slot-50x50` (Smogport city slot 50 x 50 m)
- Layers: L0
- Source SHA-256: f873b1447db97dd3029a3b4588318f60157f3c22152a2c0561399ca326bff4a2

## Findings

### ERROR GLTF_MESH_PRIMITIVE_NO_TANGENT_SPACE

Material requires a tangent space but the mesh primitive does not provide it and the material does not contain a normal map to generate it. (repeated 4 times).

Fix: Review up to five affected glTF JSON paths: /meshes/44/primitives/0/material, /meshes/45/primitives/0/material, /meshes/46/primitives/0/material, /meshes/50/primitives/0/material.

### INFO GLTF_UNUSED_OBJECT

The glTF validator reported 92 unused object(s): TEXCOORD_1 accessors ×52, TEXCOORD_2 accessors ×37, TEXCOORD_3 accessors ×3.

Fix: Examples in the glTF JSON: /meshes/0/primitives/0/attributes/TEXCOORD_1, /meshes/0/primitives/0/attributes/TEXCOORD_2, /meshes/1/primitives/0/attributes/TEXCOORD_1, /meshes/1/primitives/0/attributes/TEXCOORD_2, /meshes/2/primitives/0/attributes/TEXCOORD_1. Remove objects only after checking references and extensions.

