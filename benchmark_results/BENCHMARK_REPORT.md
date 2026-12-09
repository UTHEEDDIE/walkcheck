# Walkcheck benchmark report

Generated: 2026-12-09T15:42:44.044Z

- Repository: https://github.com/UTHEEDDIE/walkcheck
- Git commit: `e7e632c4796c4035dc1ab004e49a93c5d55ca8f5`
- Node: `v22.14.0`; CPU: Intel(R) Core(TM) i5-8250U CPU @ 1.60GHz; RAM: 8,072 MB
- Fair run: `2026-12-09T15:10:58.430Z`
- Strict run: `2026-12-06T01:19:32.989Z`; profile `smogport-slot-50x50`
- Clean controls: `2026-12-09T15:38:09.271Z`; 15 Khronos PBR assets
- Unique Group A/B files: **70**; duplicate excluded: none

## 1. Summary

This report compares scene checks under two profile setups:

1. **Fair-class run.** Each file uses the `game-prop`, `playable-interior` or `playable-level` profile assigned in `scripts/benchmark_profiles.json`. General profiles have `requiredNodePrefixes: []`, so they do not require Smogport gameplay tags.
2. **Smogport run.** The same files use `smogport-slot-50x50`, an example-game profile that requires `SPAWN_`, a reachable `ZONE_`, 50 x 30 x 50 m bounds and a 12 m2 walkable floor. This measures fit with one project-specific slot. It is not a general quality score.

The independent Khronos glTF Validator passes 64/70 files (91.4%). Walkcheck returns PASS or WARN for 1/70 (1.4%) and REJECT for 69/70 (98.6%).

9/70 files stop at L0 because of invalid files or resource limits. 0 checks crashed or timed out. The PASS/WARN/REJECT totals include L0 rejects.

63 rejected files pass the independent Khronos validator but fail checks for their assigned asset profile. These checks cover budgets, dimensions, ground contact, floor geometry and walkability.

The assignment file and raw reports are published so readers can inspect the profile choices and reproduce the results.

### Clean PBR controls

A separate current-commit run checks 15 licensed Khronos glTF Sample Assets under `benchmark_controls/reference-profile.json`, a benchmark-only L0-L2 profile that disables pivot/ground alignment for reference scans. All control findings stay in the control report; they are not mixed into the A/B percentages above.

| Controls | Validator pass | PASS | WARN | REJECT | L0 stops | Crash/timeout | Median ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| 15 | 15 | 4 | 11 | 0 | 0 | 0 | 2,940 |

- `AntiqueCamera.glb`: **WARN**, 20,066 triangles, 3,429 ms; warnings: GLTF_MESH_PRIMITIVE_GENERATED_TANGENT_SPACE;L2_DEGENERATE_TRIANGLES
- `Avocado.glb`: **WARN**, 682 triangles, 2,386 ms; warnings: L1_TEXEL_DENSITY
- `BarramundiFish.glb`: **WARN**, 3,864 triangles, 2,968 ms; warnings: L1_TEXEL_DENSITY
- `BoomBox.glb`: **WARN**, 6,036 triangles, 3,127 ms; warnings: L1_TEXEL_DENSITY
- `ChairDamaskPurplegold.glb`: **WARN**, 9,984 triangles, 2,940 ms; warnings: GLTF_MESH_PRIMITIVE_GENERATED_TANGENT_SPACE
- `CommercialRefrigerator.glb`: **PASS**, 208,679 triangles, 4,870 ms
- `Corset.glb`: **WARN**, 18,324 triangles, 3,088 ms; warnings: L1_TEXEL_DENSITY
- `DamagedHelmet.glb`: **WARN**, 15,452 triangles, 2,619 ms; warnings: GLTF_MESH_PRIMITIVE_GENERATED_TANGENT_SPACE
- `Duck.glb`: **PASS**, 4,212 triangles, 1,550 ms
- `GlamVelvetSofa.glb`: **WARN**, 4,196 triangles, 1,972 ms; warnings: GLTF_MESH_PRIMITIVE_GENERATED_TANGENT_SPACE
- `Lantern.glb`: **PASS**, 5,394 triangles, 2,186 ms
- `MetalRoughSpheres.glb`: **PASS**, 501,776 triangles, 5,547 ms
- `SheenChair.glb`: **WARN**, 39,936 triangles, 3,911 ms; warnings: GLTF_MESH_PRIMITIVE_GENERATED_TANGENT_SPACE
- `ToyCar.glb`: **WARN**, 108,936 triangles, 1,936 ms; warnings: GLTF_MESH_PRIMITIVE_GENERATED_TANGENT_SPACE
- `WaterBottle.glb`: **WARN**, 4,510 triangles, 2,022 ms; warnings: L1_TEXEL_DENSITY

## 2. Method

- Each file is checked in a fresh `node dist/cli.js check` process. A process failure does not stop checks for later files.
- The independent `gltf-validator` runs in a separate process and is stored next to the Walkcheck report.
- Profiles are assigned by intended asset class, not by the dimensions of an export. A building with a normalized 1 m scale stays classified as a building, and its scale remains a finding.
- All general profiles use `requiredNodePrefixes: []`. `SPAWN_`/`ZONE_` are required only by the two `scope: example-game` Smogport profiles.
- The byte-identical `sample (1).glb` duplicate was deleted from the input set; 70 unique Group A/B files remain.
- Source scenes are read only. The runner never modifies an input.
- The source models are not redistributed. The assigned profiles and the per-file raw reports are published so the analysis can be reproduced with the same inputs.

### Fair-class assignment

| Profile | Files | Policy |
|---|---:|---|
| `game-prop` | 19 | Vehicles, furniture, single scans and static props. L0-L2 only. |
| `playable-interior` | 21 | Interiors, compact buildings and mansion/house scenes. L0-L4. |
| `playable-level` | 30 | Cities, streets, large yards, multi-building packs and interiors over 45 m. L0-L4. |

## 3. Fair-class results

### Verdicts by assigned profile

| Profile | Files | Validator pass | PASS | WARN | REJECT | L0 stops | Crash/timeout | Median ms | p95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `game-prop` | 19 | 18 (94.7%) | 0 | 0 | 19 | 3 | 0 | 3,676 | 15,683 |
| `playable-interior` | 21 | 20 (95.2%) | 0 | 0 | 21 | 2 | 0 | 7,450 | 12,787 |
| `playable-level` | 30 | 26 (86.7%) | 0 | 1 | 29 | 4 | 0 | 8,542 | 48,932 |
| **All** | **70** | **64 (91.4%)** | **0** | **1** | **69** | **9** | **0** | **7,205** | **28,592** |

### Group A vs Group B

| Group | Files | Validator pass | PASS | WARN | REJECT |
|---|---:|---:|---:|---:|---:|
| A - structured | 38 | 34 (89.5%) | 0 | 1 | 37 |
| B - mixed asset folder | 32 | 30 (93.8%) | 0 | 0 | 32 |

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
| ERROR | `L4_NAVMESH_EMPTY` | 14 |
| ERROR | `L2_SCALE_ANOMALY` | 13 |
| ERROR | `L3_SINGLE_SIDED_WALLS` | 13 |
| ERROR | `L2_BOUNDS_Y` | 12 |
| ERROR | `L2_BOUNDS_Z` | 12 |
| WARN | `L3_FLOOR_EDGE` | 82 |
| WARN | `L1_DOUBLE_SIDED_HEAVY` | 39 |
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

### Files with PASS or WARN

| File | Profile | Verdict | Exit | Triangles | VRAM MiB | Key remaining findings |
|---|---|---|---:|---:|---:|---|
| city_scene_tokyo.glb | `playable-level` | **WARN** | 0 | 53,071 | 39.96 | L3_FLOOR_EDGE;L1_ALPHA_BLEND_MATERIAL;L1_DOUBLE_SIDED_HEAVY;L1_UV_OUT_OF_RANGE;L2_GROUND_ALIGNMENT;L4_DISCONNECTED_ISLANDS |

## 4. Smogport profile results

The same unique files, without per-file assignment, checked against `smogport-slot-50x50`. This is an example-game contract: `SPAWN_` >= 1, reachable `ZONE_` >= 1, 50 x 30 x 50 m bounds and `minWalkableAreaM2: 12`.

| Verdict | Files | Share |
|---|---:|---:|
| PASS | 0 | 0% |
| WARN | 0 | 0% |
| REJECT | 70 | 100% |
| L0 stops | 9 | 12.9% |
| Crash/timeout | 0 | 0% |

Files that pass the project profile: 0/70. The profile covers one game and one 50 x 50 m slot. Use the fair-class results to compare general asset checks.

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

## 5. Rule checks in this run

- `L1_UV_OUT_OF_RANGE` is REPEAT-aware: tiled UVs above 1.0 on REPEAT samplers are not findings.
- `L1_DOUBLE_SIDED_HEAVY` measures world-space double-sided area in m2, not local triangle count.
- `L1_ORPHAN_RESOURCE` returns indexed mesh/material/texture targets and `remediation.action: "prune_resources"`.
- `L4_REQUIRED_NODES_MISSING` has no random nearest-mesh target; `position` is absent and the suggested coordinate is in `remediation.suggestedPosition`.
- `L2_BOUNDS_X/Y/Z` list up to three largest contributing mesh nodes.
- General profiles do not require `SPAWN_`/`ZONE_`; `playable-interior` checks a plain room through L0-L4.
- Degenerate triangles, UV range and double-sided area share one pass over decoded position/UV arrays.

## 6. Performance

Longest fair-class checks:

| File | Profile | Duration ms | Triangles | Size MB |
|---|---|---:|---:|---:|
| postwar_city_-_exterior_scene.glb | `playable-level` | 63,936 | 166,600 | 110.8 |
| asia_building.glb | `playable-level` | 48,932 | 14,336 | 2.9 |
| x-city-part--6-.glb | `playable-level` | 39,522 | 1,904,292 | 98.9 |
| pack_-_low_poly_-_15_building.glb | `playable-level` | 28,592 | 85,313 | 15.5 |
| low_poly_classical_new_york_city_homes.glb | `playable-level` | 27,154 | 8,146 | 20.3 |

## 7. Reproduce the results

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
