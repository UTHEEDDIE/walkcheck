# Gatekeeper Benchmark Report

Generated: 2026-12-06T11:39:48.286Z

- Repository: https://github.com/UTHEEDDIE/walkcheck
- Git commit: `347d4547970ecfa81f24a55a741f4d64cd05fd11`
- Node: `v22.14.0`; CPU: Intel(R) Core(TM) i5-8250U CPU @ 1.60GHz; RAM: 8,072 MB
- Fair run: `2026-12-06T01:09:48.680Z`
- Strict run: `2026-12-06T01:19:32.989Z`; profile `smogport-slot-50x50`
- Unique Group A/B files: **70**; duplicate excluded: `Group_B/sample (1).glb` (Byte-identical duplicate (1776200 bytes); counting it twice inflates the sample.)

## 1. Executive summary

This report answers two different questions:

1. **Fair Class Benchmark** - is a scene ready for the kind of asset it actually is? Each file is checked with `game-prop`, `playable-interior` or `playable-level` from `scripts/benchmark_profiles.json`. General profiles have `requiredNodePrefixes: []`, so a normal room is never punished for lacking Smogport tags.
2. **Strict Custom Contract** - the same files under `smogport-slot-50x50`. That profile is an example-game contract with `SPAWN_`, reachable `ZONE_`, 50 x 30 x 50 m bounds and a 12 m2 walkable floor. It shows how a project-specific contract rejects unlabelled marketplace scenes; it is not a general quality score.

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
- The source models are not redistributed. The assigned profiles and the per-file raw reports are published so the analysis can be reproduced with the same inputs.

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

| Severity | Rule | Findings |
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

Rule counts are finding instances, not files. One file can emit the same rule more than once.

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

Files that survive the project contract without new tags: 0/70. That is expected: the contract was written for one game and one 50 x 50 m slot. The fair benchmark above is the number to quote for general asset quality.

| Strict rule | Findings |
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

Rule counts are finding instances, not files.

## 5. Rule behavior exercised by the results

- `L1_UV_OUT_OF_RANGE` is REPEAT-aware: tiled UVs above 1.0 on REPEAT samplers are not findings.
- `L1_DOUBLE_SIDED_HEAVY` measures world-space double-sided area in m2, not local triangle count.
- `L1_ORPHAN_RESOURCE` returns indexed mesh/material/texture targets and `remediation.action: "prune_resources"`.
- `L4_REQUIRED_NODES_MISSING` has no random nearest-mesh target; `position` is absent and the suggested coordinate is in `remediation.suggestedPosition`.
- `L2_BOUNDS_X/Y/Z` list up to three largest contributing mesh nodes.
- General profiles do not require `SPAWN_`/`ZONE_`; `playable-interior` checks a plain room through L0-L4.
- Degenerate triangles, UV range and double-sided area share one pass over decoded position/UV arrays.

## 6. Performance

Slowest fair-class checks:

| File | Profile | Duration ms | Triangles | Size MB |
|---|---|---:|---:|---:|
| postwar_city_-_exterior_scene.glb | `playable-level` | 21,417 | 166,600 | 110.8 |
| asia_building.glb | `playable-level` | 18,515 | 14,336 | 2.9 |
| interior_15__minimalist_panoramic_viem.glb | `playable-level` | 10,576 | 12,471 | 28.7 |
| digimon_adv_02_steel_city.glb | `playable-level` | 10,175 | 2,970,486 | 162.7 |
| cyberpunk_city.glb | `playable-level` | 9,741 | 1,257,909 | 156.6 |

## 7. Reproduce

```bash
npm install
npm run build
# Source models are not redistributed. Place them under:
#   input_files/structured_models/*.glb
#   input_files/ai_slop/*.glb
npx tsx scripts/run-benchmark.ts --classification scripts/benchmark_profiles.json --out benchmark_results
npx tsx scripts/run-benchmark.ts --profile smogport-slot-50x50 --out benchmark_results_strict
node scripts/build-fair-report.mjs
```

Raw evidence: `benchmark_raw.json`, `benchmark_results_strict/benchmark_raw.json`, per-file `agent/report.json` and `validator.stdout.json` under `_runs/`.
