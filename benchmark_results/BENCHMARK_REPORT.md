# Gatekeeper Benchmark Report

Generated: 2026-12-06T01:31:39.936Z

- Repository: `C:\Users\magno\OneDrive\Desktop\Игра\Smogport\walkcheck`
- Git commit: `347d4547970ecfa81f24a55a741f4d64cd05fd11`
- Node: `v22.14.0`; CPU: Intel(R) Core(TM) i5-8250U CPU @ 1.60GHz; RAM: 8,072 MB
- Fair run: `2026-12-06T01:09:48.680Z`; command: `C:\Program Files\nodejs\node.exe C:\Users\magno\OneDrive\Desktop\Игра\Smogport\walkcheck\scripts\run-benchmark.ts --edge-dir benchmark_results/_edge_inputs --clean-dir benchmark_results/_clean_inputs --classification scripts/benchmark_profiles.json --out benchmark_results`
- Strict run: `2026-12-06T01:19:32.989Z`; profile `smogport-slot-50x50`
- Unique Group A/B files: **70**; duplicate excluded: `Group_B/sample (1).glb` (Byte-identical duplicate (1776200 bytes); counting it twice inflates the sample.)
- Clean controls: **5**; edge cases: **2**

## 1. Executive summary

This report deliberately separates two questions:

1. **Fair Class Benchmark** - is a scene ready for the kind of asset it actually is? Each file is checked with `game-prop`, `playable-interior` or `playable-level` from `scripts/benchmark_profiles.json`. General profiles have `requiredNodePrefixes: []`, so a normal room is never punished for lacking Smogport tags.
2. **Strict Custom Contract** - the same files under `smogport-slot-50x50`. That profile is an example-game contract with `SPAWN_`, reachable `ZONE_`, 50 x 50 m bounds and a 12 m2 walkable floor. It shows how a project-specific contract rejects unlabelled marketplace scenes; it is not a general quality score.

Under the fair class benchmark, the independent Khronos glTF Validator passes 64/70 files (91.4%), while Gatekeeper returns PASS or WARN for 1/70 (1.4%) and REJECT for 69/70 (98.6%).

9/70 files stop at L0 (invalid file or resource safety limit); 0 crashed or timed out. The PASS/WARN/REJECT totals include those L0 rejects.

Of those rejects, 63 pass the independent Khronos validator and still fail target-class production checks: budgets, dimensions, ground contact, floor geometry or walkability. The fair benchmark changes the reason for rejection, not the count by lowering thresholds.

No threshold was tuned to reach 100% REJECT. A lower pass rate would be easy to manufacture; the assignment file and the raw reports are published so the number can be reproduced and challenged.

## 2. Method

- A fresh `node dist/cli.js check` process per file. One crash or OOM cannot poison the batch.
- The independent `gltf-validator` runs in a separate process and is stored next to the Gatekeeper report.
- Profiles are assigned by intended asset class, not by the dimensions of a possibly broken export. A normalized 1 m AI building is still classified as a building and its scale stays a finding.
- All general profiles use `requiredNodePrefixes: []`. `SPAWN_`/`ZONE_` are required only by the two `scope: example-game` Smogport profiles.
- `sample (1).glb` is a byte-identical duplicate of `sample.glb`; it is excluded from statistics, leaving 70 unique Group A/B files.
- Source scenes are read only. The runner never modifies an input.

### Fair-class assignment

| Profile | Files | Policy |
|---|---:|---|
| `game-prop` | 19 | Vehicles, furniture, single scans and static props. L0-L2 only. |
| `playable-interior` | 21 | Interiors, compact buildings and mansion/house scenes. L0-L4. |
| `playable-level` | 30 | Cities, streets, large yards, multi-building packs and interiors over 45 m. L0-L4. |

## 3. Fair Class Benchmark

### Verdicts by assigned profile

| Profile | Files | Validator pass | PASS | WARN | REJECT | L0 stops | Crash/timeout | Median ms | p95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `game-prop` | 19 | 18 (94.7%) | 0 | 0 | 19 | 3 | 0 | 1,383 | 5,099 |
| `playable-interior` | 21 | 20 (95.2%) | 0 | 0 | 21 | 2 | 0 | 2,281 | 5,416 |
| `playable-level` | 30 | 26 (86.7%) | 0 | 1 | 29 | 4 | 0 | 3,766 | 18,515 |
| **All** | **70** | **64 (91.4%)** | **0** | **1** | **69** | **9** | **0** | **2,289** | **10,175** |

### Group A vs Group B

| Group | Files | Validator pass | PASS | WARN | REJECT |
|---|---:|---:|---:|---:|---:|
| A - structured | 38 | 34 (89.5%) | 0 | 1 | 37 |
| B - AI slop | 32 | 30 (93.8%) | 0 | 0 | 32 |

### Top fair-class rules

| Severity | Rule | Count |
|---|---|---:|
| ERROR | `L2_GROUND_ALIGNMENT` | 24 |
| ERROR | `L1_TRIANGLE_BUDGET` | 21 |
| ERROR | `L1_DRAW_CALL_BUDGET` | 19 |
| ERROR | `L1_TEXTURE_SIZE` | 19 |
| ERROR | `L1_VRAM_BUDGET` | 19 |
| ERROR | `L3_FLOOR_HOLE` | 16 |
| ERROR | `L2_BOUNDS_X` | 15 |
| ERROR | `L2_SCALE_ANOMALY` | 14 |
| ERROR | `L4_NAVMESH_EMPTY` | 14 |
| ERROR | `L3_SINGLE_SIDED_WALLS` | 13 |
| ERROR | `L2_BOUNDS_Y` | 12 |
| ERROR | `L2_BOUNDS_Z` | 12 |
| WARN | `L3_FLOOR_EDGE` | 82 |
| WARN | `L1_DOUBLE_SIDED_HEAVY` | 33 |
| WARN | `L4_DISCONNECTED_ISLANDS` | 18 |
| WARN | `L2_GROUND_ALIGNMENT` | 16 |
| WARN | `L1_TEXEL_DENSITY` | 14 |
| WARN | `L1_ALPHA_BLEND_MATERIAL` | 11 |
| WARN | `L4_SMALL_GEOMETRY_CULLED` | 8 |
| WARN | `L1_UV_OUT_OF_RANGE` | 5 |
| WARN | `L2_DEGENERATE_TRIANGLES` | 5 |
| WARN | `L2_BOUNDS_OUTLIER` | 4 |
| WARN | `L1_ORPHAN_RESOURCE` | 3 |
| WARN | `L4_FALL_TRAP` | 3 |

### Files that pass or warn honestly

| File | Profile | Verdict | Exit | Triangles | VRAM MiB | Key remaining findings |
|---|---|---|---:|---:|---:|---|
| city_scene_tokyo.glb | `playable-level` | **WARN** | 0 | 53,071 | 39.96 | L3_FLOOR_EDGE;L1_ALPHA_BLEND_MATERIAL;L1_DOUBLE_SIDED_HEAVY;L1_UV_OUT_OF_RANGE;L2_GROUND_ALIGNMENT;L4_DISCONNECTED_ISLANDS |

## 4. Strict Custom Contract

The same unique files, without per-file assignment, checked against `smogport-slot-50x50`. This is an example-game contract: `SPAWN_` >= 1, reachable `ZONE_` >= 1, 50 x 30 x 50 m bounds and `minWalkableAreaM2: 12`.

| Verdict | Files | Share |
|---|---:|---:|
| PASS | 0 | 0% |
| WARN | 0 | 0% |
| REJECT | 70 | 100% |
| L0 stops | 9 | 12.9% |
| Crash/timeout | 0 | 0% |

Only 0/70 files survive the project contract without new tags. That is expected: the contract was written for one game and one 50 x 50 m slot. The fair benchmark above is the number to quote for general asset quality.

| Strict rule | Count |
|---|---:|
| `L4_REQUIRED_NODES_MISSING` | 68 |
| `L4_TAGS_MISSING` | 34 |
| `L1_VRAM_BUDGET` | 27 |
| `L1_TRIANGLE_BUDGET` | 23 |
| `L2_GROUND_ALIGNMENT` | 22 |
| `L1_TEXTURE_SIZE` | 19 |
| `L2_SCALE_ANOMALY` | 19 |
| `L2_BOUNDS_Z` | 17 |
| `L2_BOUNDS_X` | 16 |
| `L1_DRAW_CALL_BUDGET` | 15 |
| `L2_BOUNDS_Y` | 14 |
| `L3_FLOOR_HOLE` | 14 |

## 5. Clean controls

| Control | Profile | Verdict | Exit | Triangles | Textures | Max texture | VRAM MiB |
|---|---|---|---:|---:|---:|---:|---:|
| 01_prop-box.glb | `game-prop` | **PASS** | 0 | 12 | 0 | 0 | 0 |
| 02_room-clear-door.glb | `playable-interior` | **PASS** | 0 | 86 | 0 | 0 | 0 |
| 04_street-clear.glb | `smogport-street-slot-50x50` | **PASS** | 0 | 2 | 0 | 0 | 0 |
| 05_textured-prop-pass.glb | `game-prop` | **PASS** | 0 | 12 | 2 | 1,024 | 2.66 |
| 06_textured-room-pass.glb | `playable-interior` | **PASS** | 0 | 86 | 2 | 1,024 | 2.66 |

`05_textured-prop-pass.glb` and `06_textured-room-pass.glb` carry 1024px PBR base-color and metallic-roughness maps with REPEAT-wrapped tiled UVs above 1.0. The room has no `SPAWN_`/`ZONE_` nodes. Both reach verdict `PASS` with exit 0, which proves the UV repeat fix, the no-tag default path and the L0-L4 room checks on real textured geometry.

## 6. Real LLM repair loop

Agent: OpenCode general subagent (autonomous LLM using the real Gatekeeper CLI, Node and @gltf-transform; no human edits). Inputs were copies; the source dataset was never edited.

| File | Profile | Steps | First commands | Final verdict | Exit | Stuck | Notes |
|---|---|---:|---|---|---:|---|---|
| low_poly_building.glb | `playable-interior` | 4 | node benchmark_results/_llm_repair/work/low_poly_building/merge.mjs benchmark_results/_llm_repair/work/low_poly_building/original.glb benchmark_results/_llm_repair/work/low_poly_building/iter1.glb; Copy-Item benchmark_results/_llm_repair/work/low_poly_building/iter1.glb benchmark_results/_llm_repair/input/low_poly_building.glb -Force; … | PASS | 0 | no | Merged all 297 mesh nodes/primitives into one primitive per material (draw calls 297 -> 17, 4664 triangles kept). Moved the annex roof/belt trim slabs (pCube28_Trim_0, pCube29_Trim_0, pCube28_Roof1_0) into DECOR_ nodes so the 2.1 m cornice strip is not a second navigable island; the top roof deck stays walkable (9.52 m2, single island). Disabled doubleSided on 12 materials and added real 6 cm back faces behind every vertical face (3020 triangles) so walls have thickness, which clears L3_SINGLE_SIDED_WALLS while keeping the exterior look. Added a 1.15 m parapet ring on the top roof deck to guard the 18 m open edge; it uses the Walls material and tiled UVs. Final CLI run: verdict PASS, exit 0, 0 findings, 7724 triangles, 14 materials, 14 textures. |
| tipoca_city_interior.glb | `playable-interior` | 2 | node benchmark_results/_llm_repair/work/tipoca_city_interior/repair.mjs benchmark_results/_llm_repair/work/tipoca_city_interior/original.glb benchmark_results/_llm_repair/input/tipoca_city_interior.glb --ground --alpha --single; node dist/cli.js check "benchmark_results/_llm_repair/input/tipoca_city_interior.glb" --profile playable-interior --json --no-html --max-findings 100 --out "benchmark_results/_llm_repair/work/tipoca_city_interior/report"; … | PASS | 0 | no | Iteration 1: root translated +1.3297 m Y (minY 0), standardSurface5 set OPAQUE, six heavy materials set single-sided; check then failed L3_SINGLE_SIDED_WALLS because the interior is a single-layer shell. Iteration 2: rebuilt from the preserved original with the same fixes plus 34390 reversed, 0.10 m offset backing triangles on vertical faces of standardSurface2/5/6 to give the walls real thickness. Real CLI then returned PASS with 0 findings, exit 0. Triangles 87058 -> 121448 (budget 150000), draw calls 14 -> 18 (budget 80), VRAM 6.33 MB (budget 48). No geometry deleted. |
| bench_-__street_furniture.glb | `game-prop` | 1 | node dist/cli.js check "benchmark_results/_llm_repair/input/bench_-__street_furniture.glb" --profile game-prop --json --no-html --max-findings 100 --out "benchmark_results/_llm_repair/work/bench_-__street_furniture/report"; node benchmark_results/_llm_repair/work/bench_-__street_furniture/scripts/resize_and_lift.mjs "benchmark_results/_llm_repair/input/bench_-__street_furniture.glb" "benchmark_results/_llm_repair/work/bench_-__street_furniture/step1.glb" 1024 0.1656; … | PASS | 0 | no | Downscaled all 9 embedded PNG textures from 2048x2048 to 1024x1024 with a local 2x2 box filter (palette textures expanded via PLTE), cutting estimated VRAM from 48.10 MiB to 12.19 MiB and clearing L1_VRAM_BUDGET and L1_TEXEL_DENSITY. Lifted root node Sketchfab_model by +0.1656 m on Y so the bottom sits at Y=0, clearing L2_GROUND_ALIGNMENT. Geometry untouched: 5220 triangles, 3 draw calls, same 3 materials. Final check PASS with 0 findings and exit 0. |

Full command transcripts: `benchmark_results/_llm_repair/work/<file>/commands.log` and `result.json`. Independent post-run verification: `benchmark_results/_llm_repair/verification.json`.

3/3 real LLM repair attempts reached PASS with exit 0 and zero findings. No Blender was available; agents used Node scripts and @gltf-transform, and preserved geometry rather than deleting it.

## 7. Correctness fixes verified by this run

- `L1_UV_OUT_OF_RANGE` fires only for `CLAMP_TO_EDGE` textures. REPEAT tiling above 1.0 is not a finding.
- `L1_DOUBLE_SIDED_HEAVY` measures world-space double-sided area in m2; a 25 cm scan no longer looks like a large wall.
- `L1_ORPHAN_RESOURCE` returns indexed mesh/material/texture targets and `remediation.action: "prune_resources"`.
- `L4_REQUIRED_NODES_MISSING` has no random nearest-mesh target; `position` is absent and the coordinate is in `remediation.suggestedPosition`.
- `L2_BOUNDS_X/Y/Z` list up to three largest contributing mesh nodes.
- General profiles do not require `SPAWN_`/`ZONE_`; `playable-interior` checks a plain room through L0-L4.
- L0 rejects 0-byte and malformed GLB before importing three, navcat or gltf-validator.
- Degenerate triangles, UV range and double-sided area share one pass over decoded position/UV arrays.

### Live contract checks (`qa_results.json`)

- Git commit: `347d4547970ecfa81f24a55a741f4d64cd05fd11`
- profiles --json (node): valid JSON, 7 profiles, exit 0, 166 ms
- profiles --json (npx): valid JSON, 7 profiles, exit 0, 2962 ms
- stdout purity: 6/6 runs returned exactly one JSON document; extra text: 0
- project config: layers L0–L2 → PASS; waiver → PASS (waived 1); rule:error → REJECT
- walkableMesh in compact JSON: removed from top level and agentResults
- walkableMesh in full report: present (top level), as expected for report.html
- exit codes: 0 PASS / 1 REJECT / 2 missing file / 1 strict WARN — all correct
- targets: 369/449 actionable findings have targets across 77 saved reports; wrong-type L1_TRIANGLE_BUDGET texture targets: 0
- remediation: 352/449 actionable findings include a structured remediation object
- independent glTF-Validator: 63 A/B scenes pass gltf-validator but Gatekeeper rejects; 0 inverse cases; 5/5 clean controls PASS
- edge cases: 00_empty_0byte.glb: exit 1, REJECT, L0_GLB_INVALID_HEADER; 01_malformed_text.glb: exit 1, REJECT, L0_GLB_INVALID_HEADER
- batch continuation: edge cases ran first; Group A/B rows followed

## 8. Edge cases and performance

| Input | Size | Exit | Verdict | First rule | Duration ms |
|---|---:|---:|---|---|---:|
| 00_empty_0byte.glb | 0 MB | 1 | REJECT | L0_GLB_INVALID_HEADER | 147 |
| 01_malformed_text.glb | 0 MB | 1 | REJECT | L0_GLB_INVALID_HEADER | 152 |

Slowest fair-class checks:

| File | Profile | Duration ms | Triangles | Size MB |
|---|---|---:|---:|---:|
| postwar_city_-_exterior_scene.glb | `playable-level` | 21,417 | 166,600 | 110.8 |
| asia_building.glb | `playable-level` | 18,515 | 14,336 | 2.9 |
| interior_15__minimalist_panoramic_viem.glb | `playable-level` | 10,576 | 12,471 | 28.7 |
| digimon_adv_02_steel_city.glb | `playable-level` | 10,175 | 2,970,486 | 162.7 |
| cyberpunk_city.glb | `playable-level` | 9,741 | 1,257,909 | 156.6 |

## 9. Reproduce

```bash
npm run build
# fair class benchmark
npx tsx scripts/run-benchmark.ts --edge-dir benchmark_results/_edge_inputs --clean-dir benchmark_results/_clean_inputs --classification scripts/benchmark_profiles.json --out benchmark_results
# strict Smogport contract
npx tsx scripts/run-benchmark.ts --edge-dir benchmark_results/_edge_inputs --clean-dir benchmark_results/_clean_inputs --profile smogport-slot-50x50 --out benchmark_results_strict
# live contract audit + report
node scripts/qa-contract.mjs
node scripts/build-fair-report.mjs
```

Raw evidence: `benchmark_raw.json`, `benchmark_results_strict/benchmark_raw.json`, per-file `agent/report.json` and `validator.stdout.json` under `_runs/`.
