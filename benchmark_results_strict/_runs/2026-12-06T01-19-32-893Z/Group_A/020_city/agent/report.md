# Gatekeeper report: city.glb

- Verdict: **REJECT**
- Profile: `smogport-slot-50x50` (Smogport city slot 50 x 50 m)
- Layers: L0
- Source SHA-256: 98a8ec73f7100a5f289951254231892fbde353e137eb21d767c5b2ebcdacaa1f

## Findings

### ERROR GLTF_ANIMATION_SAMPLER_ACCESSOR_WITH_BYTESTRIDE

bufferView.byteStride must not be defined for buffer views used by animation sampler accessors. (repeated 64 times).

Fix: Review up to five affected glTF JSON paths: /animations/0/samplers/0/output, /animations/0/samplers/1/output, /animations/0/samplers/2/output, /animations/0/samplers/3/output, /animations/0/samplers/4/output.

### INFO GLTF_UNUSED_OBJECT

The glTF validator reported 904 unused object(s): TEXCOORD_1 accessors ×445, TEXCOORD_2 accessors ×445, TEXCOORD_0 accessors ×14.

Fix: Examples in the glTF JSON: /meshes/0/primitives/0/attributes/TEXCOORD_1, /meshes/0/primitives/0/attributes/TEXCOORD_2, /meshes/1/primitives/0/attributes/TEXCOORD_1, /meshes/1/primitives/0/attributes/TEXCOORD_2, /meshes/2/primitives/0/attributes/TEXCOORD_1. Remove objects only after checking references and extensions.

