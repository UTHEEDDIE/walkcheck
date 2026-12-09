# Real repair-loop artifacts

These runs were produced with the real CLI, not with mocked handlers:

```bash
WALKCHECK_MEMORY_HEADROOM_MB=64 node dist/cli.js check <scene> --profile playable-interior --json --no-html --out <dir>/before
WALKCHECK_MEMORY_HEADROOM_MB=64 node dist/cli.js optimize <scene> --out <dir>/optimized.glb --force --json
WALKCHECK_MEMORY_HEADROOM_MB=64 node dist/cli.js check <dir>/optimized.glb --profile playable-interior --json --no-html --out <dir>/after
```

## low_poly_building.glb

- Before: `REJECT`, 4,664 triangles, 297 draw calls.
- Primary error: `L1_DRAW_CALL_BUDGET` (297 > 80), remediation `merge_primitives`.
- gltfpack WASM reduced the file from 894,124 to 356,912 bytes and kept the same triangle/draw-call counts.
- After: still `REJECT`. This is an honest negative result: compression is not primitive merging, and the report tells the agent so.

## tipoca_city_interior.glb

- Before: `REJECT`, 87,058 triangles, 14 draw calls.
- Primary error: `L2_GROUND_ALIGNMENT` (1.33 m below Y = 0).
- `walkcheck fix` applied `ground-align:1.33m` to a copy.
- After fix: `WARN`, with only `L1_ALPHA_BLEND_MATERIAL` and `L1_DOUBLE_SIDED_HEAVY` remaining.
- gltfpack reduced the file from 4,179,320 to 438,912 bytes; rechecking the optimized copy still reports the same ground-alignment error until the safe fix is applied. This exposes the real order of operations: optimize first, then apply placement fixes, then check the final artifact.

Raw reports and stdout logs are stored next to each scene directory.
