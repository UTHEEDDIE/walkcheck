# Gatekeeper report: lowpoly_city_street_pack_buildings_stylized.glb

- Verdict: **REJECT**
- Profile: `smogport-slot-50x50` (Smogport city slot 50 x 50 m)
- Layers: L0
- Source SHA-256: 9cfab0b4f8c90803a37a6a7771730e9c40638bb95b259fc67fe9b55d98368704

## Findings

### ERROR GLTF_NODE_MATRIX_NON_TRS

Matrix must be decomposable to TRS.

Fix: Open /nodes/342/matrix in the glTF JSON and review this validator finding.

### INFO GLTF_UNUSED_OBJECT

The glTF validator reported 35 unused object(s): TEXCOORD_1 accessors ×16, TEXCOORD_0 accessors ×11, TEXCOORD_2 accessors ×8.

Fix: Examples in the glTF JSON: /meshes/21/primitives/0/attributes/TEXCOORD_0, /meshes/23/primitives/0/attributes/TEXCOORD_0, /meshes/25/primitives/0/attributes/TEXCOORD_1, /meshes/26/primitives/0/attributes/TEXCOORD_0, /meshes/26/primitives/0/attributes/TEXCOORD_1. Remove objects only after checking references and extensions.

