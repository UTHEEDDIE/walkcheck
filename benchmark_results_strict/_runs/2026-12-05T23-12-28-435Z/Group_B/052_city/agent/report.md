# Gatekeeper report: city.glb

- Verdict: **REJECT**
- Profile: `smogport-slot-50x50` (Smogport city slot 50 x 50 m)
- Layers: L0
- Source SHA-256: 561b3fea433eab221a688743bd27e19b0b4451eb83543c5c477f6cb3d072a8d4

## Findings

### ERROR GLTF_ANIMATION_SAMPLER_ACCESSOR_WITH_BYTESTRIDE

bufferView.byteStride must not be defined for buffer views used by animation sampler accessors. (repeated 6 times).

Fix: Review up to five affected glTF JSON paths: /animations/0/samplers/0/output, /animations/0/samplers/1/output, /animations/0/samplers/2/output, /animations/1/samplers/0/output, /animations/1/samplers/1/output.

### INFO GLTF_UNUSED_OBJECT

The glTF validator reported 129 unused object(s): TEXCOORD_3 accessors ×34, TEXCOORD_1 accessors ×33, TEXCOORD_2 accessors ×31, TEXCOORD_4 accessors ×8, TEXCOORD_5 accessors ×8, TEXCOORD_6 accessors ×8, TEXCOORD_0 accessors ×7.

Fix: Examples in the glTF JSON: /meshes/0/primitives/0/attributes/TEXCOORD_3, /meshes/1/primitives/0/attributes/TEXCOORD_3, /meshes/2/primitives/0/attributes/TEXCOORD_1, /meshes/2/primitives/0/attributes/TEXCOORD_2, /meshes/2/primitives/0/attributes/TEXCOORD_3. Remove objects only after checking references and extensions.

