# Gatekeeper

**A deterministic local CLI/MCP linter for glTF 2.0 scenes: the "ESLint / customs checkpoint" for `.glb` and `.gltf` files used by AI agents, web engines, and game pipelines.**

Gatekeeper validates structure, budgets, scale, pivots, floor surfaces, and capsule-based reachability, then returns machine-readable repair targets. It does not upload files, run a cloud service, or require a database.

```text
inspect -> check -> read targets/remediation -> fix -> check again
```

The CLI and the local stdio MCP server use the same analyzer. A clean pass is small; a failing scene tells an agent exactly which node, material, or texture to fix.

## Quick start

Requires Node.js 22.12 or newer.

```bash
npm install
npm run build

# Human-readable report + HTML viewer in ./output
node dist/cli.js check ./scene.glb --out ./output

# Agent loop: one JSON document on stdout, logs on stderr
node dist/cli.js check ./scene.glb --json --no-html --max-findings 25

# A prop and a large location use different target contracts
node dist/cli.js check ./chair.glb --profile game-prop --out ./output
node dist/cli.js check ./street.glb --profile playable-level --out ./output

# Discover exact profile IDs and budgets
node dist/cli.js profiles --json
```

Without `--profile` and without `gatekeeper.config.json`, the default is **`playable-interior`**. It has no required gameplay tags.

After `npm link` or installation, the `gatekeeper` binary is available:

```bash
gatekeeper check ./scene.glb --json --no-html
gatekeeper profiles --json
gatekeeper mcp
```

Agent contract: [`SKILL.md`](SKILL.md). Detailed setup: [`AGENTS.md`](AGENTS.md), [`docs/agent-setup.md`](docs/agent-setup.md), [`llms.txt`](llms.txt).

### Exit codes

| Code | Meaning |
|---:|---|
| `0` | PASS, or WARN without `--strict` / `--fail-on-warn` |
| `1` | REJECT, or WARN with `--strict` / `--fail-on-warn` |
| `2` | Launch error: `INPUT_UNREADABLE`, unsupported format, unknown profile, invalid argument, malformed config/profile |

With `--json`, a launch error is a single JSON document on stdout, for example:

```json
{ "error": { "code": "INPUT_UNREADABLE", "message": "The scene file could not be read." } }
```

A missing required CLI argument also returns `2` with `INVALID_ARGUMENT` when `--json` is used. Diagnostics and the saved-file notice stay on stderr.

## CLI reference

### `check`

```bash
gatekeeper check <scene.glb|scene.gltf> [options]
```

| Flag | Behavior |
|---|---|
| `-p, --profile <id|profile.json>` | Built-in ID or custom JSON profile. Default: `playable-interior`. |
| `--config <file>` | Project config. Default: `./gatekeeper.config.json` when present. |
| `--out <directory>` | Output directory for reports. Default: `./output`. |
| `--max-input-mib <MiB>` | Combined scene and external-resource cap. Default: `256`; maximum: `8192`. |
| `--json` | One compact JSON document on stdout; logs on stderr. |
| `--format json|sarif` | JSON report (default) or SARIF 2.1.0 (`report.sarif`). |
| `--map <file.svg>` | Write a 2D top-down SVG map of the walkable mesh and L3/L4 findings. |
| `--no-html` | Do not generate `report.html`. |
| `--max-findings <N>` | Cap findings in the JSON report. Default: `25` with `--json`. |
| `--strict` / `--fail-on-warn` | Return exit `1` for WARN as well as REJECT. |

`--json` guarantees:

- stdout contains exactly one JSON document and nothing else;
- stderr carries diagnostics and the saved-file notice;
- `INFO` findings are omitted;
- `walkableMesh` is removed from the top level and every `agentResults` entry;
- `totalFindings` and `findingsTruncated` report the real count and truncation;
- `report.json` on disk uses the same compact shape.

`report.html` is generated unless `--no-html` is passed. `report.md` is written for JSON runs. SARIF runs write `report.sarif`.

### `profiles`

```bash
gatekeeper profiles --json
```

Returns the exact built-in profile IDs plus machine-readable metadata: `id`, `name`, `scope`, `useCase`, `enabledLayers`, `boundsRangeMeters`, `requiredNodePrefixes`, `vramMode`, budgets, agent settings, required nodes and naming prefixes.

### `fix`

```bash
gatekeeper fix <scene.glb> --out <fixed.glb> [--profile <id|profile.json>] [--config <file>] [--json]
```

`--out` is required. The input file is never modified. Safe fixes currently applied:

- absolute scale for negative-scale mesh nodes (`abs-scale`);
- root translation so the model bottom sits at Y=0 (`ground-align`);
- unused texture removal (`prune-texture`).

This is deliberately limited. It does not rewrite topology, decimate, invent UVs, or add gameplay tags.

### `diff`

```bash
gatekeeper diff before.json after.json [--json]
```

Compares two Gatekeeper JSON reports and returns `fixed`, `remaining`, and `regressions` counts/lists. `INFO` findings are ignored. Truncated reports produce a warning because the comparison would be incomplete.

### `skill`, `--help`, `serve`, `mcp`

```bash
gatekeeper skill          # print SKILL.md for an agent
gatekeeper --help
gatekeeper check --help
gatekeeper serve ./output --scene ./scene.glb --no-open
gatekeeper mcp
```

`serve` hosts the interactive report viewer and ZIP package on `localhost:4173`; scene/resource hashes are checked against `report.json`. `mcp` starts the local stdio server described below.

## Project config

Place `gatekeeper.config.json` in the project root or pass `--config`. The CLI and MCP `check_scene` use the same loader. Supported keys are only:

| Key | Purpose |
|---|---|
| `extends` | Built-in profile ID or path to a custom profile. |
| `layers` | Selected layers, e.g. `["L0", "L1", "L2"]`. L3 and L4 are coupled: include both or neither. |
| `rules` | Per-rule severity and budget overrides. |
| `waivers` | Targeted exceptions by rule and optional node/material. |

Example (also in [`docs/gatekeeper.config.example.json`](docs/gatekeeper.config.example.json)):

```json
{
  "extends": "playable-interior",
  "layers": ["L0", "L1", "L2"],
  "rules": {
    "L1_VRAM_BUDGET": { "mode": "compressed-bptc", "maxMB": 64 },
    "L1_TRIANGLE_BUDGET": { "max": 120000 }
  },
  "waivers": [
    { "rule": "L3_SINGLE_SIDED_WALLS", "node": "Flag_Banner_01", "reason": "Intentional banner" }
  ]
}
```

`rules` severity accepts `off`, `warn`, or `error`. Budget overrides are validated:

- `L1_TRIANGLE_BUDGET.max` and `L1_DRAW_CALL_BUDGET.max`;
- `L1_VRAM_BUDGET.maxMB`, `.mode` (`raw-rgba8`, `compressed-engine`, `compressed-bptc`), `.ratio`;
- `L1_TEXTURE_SIZE.maxDim`.

`compressed-engine` uses a 4:1 estimate by default; `compressed-bptc` maps to the compressed mode with a 6:1 estimate. `raw-rgba8` is 1:1 with an explicit raw texture breakdown in the report. Unknown keys, invalid severities, and budget fields on the wrong rule are rejected instead of silently ignored.

`floorTagPrefixes` is a **profile** field (`walkabilityConfig.floorTagPrefixes`, default `["FLOOR_"]`), not a `gatekeeper.config.json` key.

Memory guard environment variables:

| Variable | Default | Meaning |
|---|---:|---|
| `WALKCHECK_MEMORY_HEADROOM_MB` | `384` | Safety reserve kept free before analysis. |
| `WALKCHECK_WORKING_SET_MULTIPLIER` | `3` | Estimated working-set multiplier over input size. |

The CLI lazy-loads the analyzer, navcat, HTML renderer and report package. On the 8 GB benchmark host, `profiles --json` measured about 166-207 ms and `--help` about 230 ms; `npx` adds npm startup time. `check` only imports the heavy stack after the L0 preflight.

## Built-in profiles

Default: **`playable-interior`**. Profiles are strict JSON; unknown fields are rejected.

| ID | Scope | Intended asset | Layers | Bounds (m) | VRAM | Triangles | Required tags |
|---|---|---|---|---|---|---|---|
| `web-commerce` | general | Web product/showroom | L0-L2 | 0.05-10 | 64 MiB raw RGBA8 | 100,000 | none |
| `game-prop` | general | Prop, furniture, vehicle | L0-L2 | 0.1-20 | 32 MiB compressed | 50,000 (WARN at 30,000) | none |
| `playable-interior` | general | Room/interior/compact building | L0-L4 | 4-50 | 48 MiB compressed | 150,000 | none |
| `playable-level` | general | Yard/street/city block/large map | L0-L4 | 10-120 | 128 MiB compressed | 350,000 | none |
| `ai-raw-gate` | general | Fresh AI scan before cleanup | L0-L2 | 0.05-20 | 32 MiB compressed | 50,000 | none |
| `smogport-slot-50x50` | example-game | Griftport/Smogport city slot | L0-L4 | 4-50 | 48 MiB compressed | 150,000 | `SPAWN_ >= 1`, reachable `ZONE_ >= 1` |
| `smogport-street-slot-50x50` | example-game | Griftport/Smogport street | L0-L4 | 4-50 | 48 MiB compressed | 150,000 | `SPAWN_`, `ZONE_`, connector routes |

Legacy IDs are aliases, not separate built-ins:

- `prop-asset` -> `game-prop`
- `indie-interior` -> `playable-interior`
- `webgl-room` -> `web-commerce`

`playable-level` uses a 0.30 m voxel and a 0.30 m surface-sample step, so a 120 m scene fits the L3/L4 grid instead of stopping at a grid limit. General profiles have `requiredNodePrefixes: []`; only the example-game Smogport profiles require gameplay tags.

## Validation layers and core rules

### L0 - file safety and glTF structure

| Rule | Severity | What it catches |
|---|---|---|
| `L0_GLB_INVALID_HEADER` | ERROR | Empty/truncated GLB or bad magic. Checked before heavy imports. |
| `L0_GLB_VERSION` / `L0_GLB_LENGTH_MISMATCH` | ERROR | Unsupported GLB version, or the header length does not match the file size. |
| `L0_GLTF_INVALID_JSON` | ERROR | Empty, `null`, or malformed `.gltf` JSON. |
| `L0_TEXTURE_BYTES_LIMIT` | ERROR | A texture exceeds the 32 MB safety limit. |
| `L0_TEXTURE_COUNT_LIMIT` | ERROR | More than 512 declared texture images. |
| `L0_COMBINED_BYTES_LIMIT` / `L0_FILE_TOO_LARGE` | ERROR | Scene plus external resources exceed the configured input limit. |
| `L0_MEMORY_BUDGET` / `L0_JSON_HEAP_LIMIT` | ERROR | The host cannot safely hold the working set. |
| `L0_INVALID_GEOMETRY` | ERROR | Non-finite POSITION components (NaN/Infinity). |
| `L0_RESOURCE_PREFLIGHT` / `L0_RESOURCE_PATH` | ERROR | External resources outside the scene directory or unsafe resource reads. |
| `GLTF_*` | ERROR/WARN/INFO | Khronos glTF Validator diagnostics, grouped and deduplicated by code/severity/message. Severity is preserved; unsupported extensions are WARN. |

### L1 - budgets and materials

| Rule | Severity | What it catches |
|---|---|---|
| `L1_TRIANGLE_BUDGET` | ERROR; WARN above `maxTrianglesWarn` where configured | Triangle count over the profile budget; targets list the heaviest node names. |
| `L1_DRAW_CALL_BUDGET` | ERROR | Draw calls over budget; targets list contributing nodes and materials. |
| `L1_VRAM_BUDGET` | ERROR | Estimated VRAM over budget. `compressed-engine` is an approximation (default 4:1); reports include raw RGBA8 and compressed breakdown. |
| `L1_TEXTURE_SIZE` | ERROR | Texture dimension over `maxTextureSize`; targets list texture names/indexes. |
| `L1_TEXTURE_SIZE_UNKNOWN` | WARN | Image dimensions could not be determined. |
| `L1_ORPHAN_RESOURCE` | WARN | Unused meshes, materials, and textures; targets carry indices (`mesh[i]`, `material[i]`, `texture[i]`) and `remediation.action = "prune_resources"`. |
| `L1_DOUBLE_SIDED_HEAVY` | WARN | Double-sided surfaces accumulating at least 10 m2 of world-space area on a node/material; measured in m2, not triangle percentage. |
| `L1_UV_OUT_OF_RANGE` | WARN | UVs outside [0,1] on a CLAMP_TO_EDGE axis, or exporter anomalies with absolute U/V over 100. REPEAT-tiled UVs above 1.0 are accepted. |
| `L1_ALPHA_BLEND_MATERIAL` | WARN | Large primitives (>= 500 triangles) using `BLEND`. |
| `L1_TEXTURE_NPOT` | WARN | Non-power-of-two texture dimensions. |
| `L1_TEXEL_DENSITY` | WARN | A 2048+ texture on a scene smaller than 2 m; likely wasted texel density. |
| `L1_MISSING_UV` | ERROR | A textured material on a primitive without TEXCOORD_0. |

The previous `L1_DOUBLE_SIDED_LARGE` diagnostic is now `L1_DOUBLE_SIDED_HEAVY`.

### L2 - space, scale, pivot, geometry

| Rule | Severity | What it catches |
|---|---|---|
| `L2_BOUNDS_X` / `L2_BOUNDS_Y` / `L2_BOUNDS_Z` | ERROR | Scene size exceeds the profile axis limit; targets list up to three largest contributing mesh nodes. |
| `L2_BOUNDS_OUTLIER` | WARN | A small number of distant nodes inflate compact bounds; the hint lists nodes and coordinates. |
| `L2_SCALE_ANOMALY` | ERROR if below minimum; WARN if absurdly large | Largest dimension below `minLargestDimensionMeters` (AI-normalized assets) or above `100 x` the profile maximum. |
| `L2_GROUND_ALIGNMENT` | WARN/ERROR by offset | Bottom is not at Y=0; `remediation.action = "translate_root"` carries the exact Y delta. |
| `L2_NEGATIVE_SCALE` | ERROR | Negative world-matrix determinant, which flips normals/winding. |
| `L2_DEGENERATE_TRIANGLES` | WARN | Zero-area or non-finite triangles. |
| `L2_DETACHED_CLUSTERS` | WARN | Separate geometry clusters/leftover kit pieces. |
| `L2_GODOT_COLLISION_BUDGET` | WARN | `-col`, `-colonly`, `-convcol`, `-navmesh` nodes above 2,000 collision triangles. |
| `L2_NO_ACTIVE_GEOMETRY` / `L2_DEGENERATE_GEOMETRY` | ERROR | No visible geometry, or zero extent with triangles present. |
| `L2_PIVOT_NODE_*` / `L2_PIVOT_OFFSET` | ERROR/WARN | Missing/duplicate configured pivot or pivot offset from the base center. |
| `L2_CONNECTOR_*` | ERROR | Connector nodes missing, duplicated, outside position tolerance or direction tolerance. |

### L3 - floors and walls

| Rule | Severity | What it catches |
|---|---|---|
| `L3_FLOOR_HOLE` | ERROR | A support gap inside a horizontal surface connected to the walkable navmesh. Uses `floorTagPrefixes` (default `FLOOR_`), `minimumHoleAreaM2`, headroom above the opening, `lowerY` clearance below it, and mesh-node votes for the rim targets. |
| `L3_SINGLE_SIDED_WALLS` | ERROR when exposure is significant; WARN otherwise | Large vertical single-sided surfaces with open space behind the reverse faces. Uses reverse rays and reports affected nodes/materials. |
| `L3_FLOOR_EDGE` | WARN | Unguarded elevated floor edges. Per-cell edges are aggregated by surface node and 10 m XZ buckets; the five longest groups are reported with targets. |
| `L3_GRID_LIMIT` / `L3_SAMPLE_LIMIT` | ERROR | Floor sampling skipped because the scene exceeds the safe grid/ray budget. A skipped L3 result is not a pass. |
| `L3_SINGLE_SIDED_ANALYSIS_LIMIT` | WARN | A very large node was not verified within the safe single-sided-wall budget. |

### L4 - capsule walkability through navcat

| Rule | Severity | What it catches |
|---|---|---|
| `L4_NAVMESH_EMPTY` | ERROR | No connected navigation mesh for the configured agent. |
| `L4_DISCONNECTED_ISLANDS` | WARN | Multiple significant disconnected walkable islands. |
| `L4_BOTTLENECK` | ERROR/WARN by voxel tolerance | Passage narrower than the profile doorway width; WARN only within grid tolerance. |
| `L4_FALL_TRAP` | ERROR if the landing is a ZONE, WARN otherwise | Drop without a return route. |
| `L4_REQUIRED_NODES_MISSING` | ERROR | Profiles that declare required prefixes (for example `SPAWN_`/`ZONE_`) have fewer nodes than required. General profiles declare none. The finding has no random mesh target; the suggested coordinate is in `remediation.suggestedPosition`. |
| `L4_WALKABLE_AREA_LOW` | ERROR/WARN | Total navmesh area below `minWalkableAreaM2` (ERROR), or the main connected component is under 20% of valid navmesh (ERROR below 5%, WARN otherwise). |
| `L4_SMALL_GEOMETRY_CULLED` | WARN | Small meshes excluded by profile filtering. |
| `L4_GEOMETRY_LIMIT` | WARN | Navmesh build skipped above the safe structural triangle limit (2,000,000). |
| `L4_GRID_LIMIT` | ERROR | Heightfield grid above the safe cell limit; L4 is unverified. |
| `L4_TAGS_MISSING` | ERROR only for profiles requiring both tags | Legacy Smogport completeness check; general profiles do not emit it. |
| `L4_REQUIRED_NODE_*` / `L4_ZONE_*` / `L4_CONNECTOR_ROUTE_UNREACHABLE` | ERROR/WARN | Reachability, start point, zone landing, and connector route rules. |
| `L4_NO_WALKABLE_SURFACE`, `L4_NAVMESH_BUILD_FAILED`, `L4_VOXEL_LIMIT` | ERROR | No walkable surface, navmesh build failure, or agent dimensions outside voxel limits. |

L3 and L4 are one coupled walkability pass. Include both in `layers` or neither; `checksPerformed` reports both when they run.

## Output formats

- **Compact agent JSON** (`--json`): one document, `findings` capped, `INFO` omitted, render-only `walkableMesh` stripped. Findings carry `ruleId`, `severity`, `layer`, `measured`, `limit`, `position` when applicable, `targets`, `remediation`, `message`, and `hint`.
- **`remediation`**: structured repair actions such as `decimate`, `merge_primitives`, `resize_texture`, `translate_root`, `apply_scale`, `add_required_node`, `close_opening`, `add_guardrail`, `widen_passage`, `prune_resources`, `fix_bounds`, `rescale_to_meters`.
- **SARIF 2.1.0**: `--format sarif` writes `report.sarif` with findings, targets, remediation, and logical locations.
- **`report.json` / `report.md`**: machine-readable and repair-oriented Markdown.
- **`report.html`**: interactive Three.js viewer with overlays, findings, agent selector, and ZIP export button (unless `--no-html`).
- **2D SVG**: `--map file.svg` writes a top-down map of the walkable mesh and L3/L4 markers.
- **ZIP**: streamed by `serve` on request with HTML, JSON, Markdown, launcher, and source scene/resources.

## MCP

```bash
gatekeeper mcp
```

Local stdio JSON-RPC; three tools:

| Tool | Purpose |
|---|---|
| `list_profiles` | Exact profile IDs, `scope`, `useCase`, layers, bounds, budgets, tags, agents. |
| `check_scene` | Real validation with compact report, findings, targets, remediation; HTML off by default. |
| `inspect_scene_nodes` | Node names, world sizes, materials, triangle/instance counts, and tags without L4. |

```json
{
  "mcpServers": {
    "gatekeeper": {
      "command": "npx",
      "args": ["gatekeeper", "mcp"]
    }
  }
}
```

For a source checkout use `node` with the absolute path to `dist/cli.js` and `mcp`.

`check_scene` accepts:

```json
{
  "filePath": "scene.glb",
  "profile": "playable-interior",
  "customProfilePath": null,
  "maxFindings": 25,
  "writeHtmlReport": false
}
```

`profile` defaults to `playable-interior`. `customProfilePath` takes precedence. Project config `extends` wins when no explicit profile is passed. The MCP process reads `gatekeeper.config.json` from its working directory, same as the CLI.

## Benchmark: why human-authored and AI-generated scenes need a gate

The full generated report is [`benchmark_results/BENCHMARK_REPORT.md`](benchmark_results/BENCHMARK_REPORT.md). Raw data: [`benchmark_raw.json`](benchmark_results/benchmark_raw.json), strict raw: [`benchmark_results_strict/benchmark_raw.json`](benchmark_results_strict/benchmark_raw.json), CSV: [`benchmark_summary.csv`](benchmark_results/benchmark_summary.csv), QA: [`qa_results.json`](benchmark_results/qa_results.json).

**Important scope note:** the final committed run uses **70 unique Group A/B files** (38 A, 32 B), **5 clean controls**, **2 edge cases**, and **78 tests**. The duplicate `sample (1).glb` is excluded. Older drafts that quote 76 files, 71 scenes, 68 tests, 3 controls, or a synthetic 5/5 repair loop are superseded; the figures below are recomputed from the committed raw JSON at code commit `347d454` (evidence commit `981e48f`).

### The standard gap

| Run | Files | Khronos Validator pass | Gatekeeper PASS/WARN | REJECT | L0 stops | Crash/timeout |
|---|---:|---:|---:|---:|---:|---:|
| Fair class (target-profile assignment) | 70 | 64 (91.4%) | 1 (1.4%) | 69 (98.6%) | 9 | 0 |
| Strict `smogport-slot-50x50` contract | 70 | 64 (91.4%) | 0 | 70 (100%) | 9 | 0 |
| Clean controls | 5 | 5 | 5 | 0 | 0 | 0 |

- 61/70 files reached L1-L4; 9 were cleanly stopped at L0.
- 63 fair-class REJECTs pass the Khronos validator and still fail target-class production checks.
- Under the strict Smogport contract, 68/70 files fail `L4_REQUIRED_NODES_MISSING` and 34 emit `L4_TAGS_MISSING`: the strict contract is a project gate, not a general quality score.
- The fair-class run assigns `game-prop` to 19 files, `playable-interior` to 21, and `playable-level` to 30 via [`scripts/benchmark_profiles.json`](scripts/benchmark_profiles.json).

### Group A vs Group B: different failure modes

Group A is the structured marketplace/human-authored folder. Group B is the original "AI slop" folder; it contains AI-generated scenes and some marketplace-like scenes, not a pure AI-only corpus.

| Metric | Group A (38) | Group B (32) |
|---|---:|---:|
| Reached L1-L4 | 31 | 30 |
| Clean L0 stops | 7 | 2 |
| Khronos Validator pass | 34 (89.5%) | 30 (93.8%) |
| Median triangles (max) | 59,920 (2,500,000) | 75,264 (3,543,337) |
| Median draw calls (max) | 45 (1,357) | 14.5 (512) |
| Median compressed VRAM (max) | 47.6 MB (574.2 MB) | 18.2 MB (169.6 MB) |
| Median connected navmesh | 20.6% | 24.3% |
| Median check time | 3,551 ms | 2,979.5 ms |

Medians use rows that reached L1-L4; L0 stops are excluded from metric medians.

| Signal (files with rule) | Group A | Group B |
|---|---:|---:|
| `L1_VRAM_BUDGET` | 39.5% | 37.5% |
| `L1_DRAW_CALL_BUDGET` | 31.6% | 9.4% |
| `L2_NEGATIVE_SCALE` | 5.3% | 0% |
| `L2_BOUNDS_*` / `L2_SCALE_ANOMALY` | 50.0% | 59.4% |
| `L2_DETACHED_CLUSTERS` | 5.3% | 0% |
| Any L4 walkability/reachability rule | 55.3% | 78.1% |
| UV/material traps (`L1_UV_OUT_OF_RANGE`, `L1_MISSING_UV`, `L1_ALPHA_BLEND_MATERIAL`, `L1_DOUBLE_SIDED_HEAVY`) | 73.7% | 28.1% |
| `L2_DEGENERATE_TRIANGLES` | 0% | 15.6% |
| `L1_TEXTURE_NPOT` or `L1_TEXEL_DENSITY` | 7.9% | 40.6% |
| `L3_SINGLE_SIDED_WALLS` | 13.2% | 25.0% |
| `L1_ORPHAN_RESOURCE` | 0% | 9.4% |
| `L3_FLOOR_HOLE` | 7.9% | 12.5% |
| `L1_TRIANGLE_BUDGET` | 28.9% | 37.5% |

The split is the useful part: **Group A mostly fails on export hygiene and budgets** (VRAM, draw calls, exploded units, detached pieces). **Group B more often fails on geometry and normalization** (degenerate triangles, NPOT/texel density, 4K maps on tiny objects, single-sided shells, orphan resources, normalized 1-2 m scales). Both groups fail walkability often; the strict contract makes that visible.

`L1_UV_OUT_OF_RANGE` is already REPEAT-aware: tiled UVs above 1.0 on REPEAT samplers are not findings. The UV/material signal above counts only CLAMP-axis violations or |u|/|v| > 100 anomalies.

### Scene-like subset and agent token economics

To separate props/vehicles from interiors and levels, the final run defines **Scene-like** as a row that reached L1-L4 and has `boundsMaxDimension` between 4 and 120 m. That gives **31 scenes** (the older 28-scene draft is superseded).

| Scene-like metric | Value |
|---|---:|
| Scenes | 31 |
| Median triangles | 50,912 |
| Median draw calls | 35 |
| Median compressed VRAM | 17.4 MB |
| Median connected navmesh | 58.6% |
| Median check time | 3,262 ms |
| Median raw report -> agent JSON tokens | 14,055 -> 4,485 (68.1% reduction) |
| Mean raw report -> agent JSON tokens | 46,326.5 -> 4,337.9 (90.6% reduction) |

Across all 61 OK scenes, the median raw report is 4,497 tokens and the compact agent report is 3,626 tokens (19.4% reduction); the largest agent report is 5,977 tokens. The extreme case `pack_-_low_poly_-_15_building.glb` goes from **335,245 -> 3,749 tokens (98.9% reduction)**.

### Contract completeness and QA

From [`qa_results.json`](benchmark_results/qa_results.json) and the final audit:

- 6/6 live runs produced exactly one JSON document on stdout with no extra text.
- 0 `walkableMesh` leaks across 77 saved reports.
- 369/449 actionable findings carry targets (82.2%); 352/449 carry structured remediation (78.4%).
- L1 budget targets: 80/80 across triangle, draw-call, VRAM, and texture-size rules.
- L3 single-sided walls: 13/13 with targets; detached clusters: 2/2; wrong-type `L1_TRIANGLE_BUDGET` texture targets: 0.
- 78/78 tests pass (`npm test`); `npm run build` is clean.
- Config layers/waivers/severity, SARIF 2.1.0, SVG map, safe `fix`, and `diff` were exercised on the real CLI.
- 5/5 clean controls PASS exit 0.
- Real LLM repair loop: **3/3 PASS, exit 0, zero findings** on copies of `low_poly_building.glb` (4 steps), `tipoca_city_interior.glb` (2 steps), and `bench_-__street_furniture.glb` (1 step). Repairs used Node/@gltf-transform and the real CLI; no Blender. Transcripts: `benchmark_results/_llm_repair/`.

## Honest limitations

- The strict A/B comparison uses `smogport-slot-50x50`, a game-specific 50 x 50 m contract requiring `SPAWN_`/`ZONE_`. Props, vehicles, and large maps do not fit that contract by design; the fair-class section reassigns them to `game-prop`/`playable-interior`/`playable-level`.
- Group B is the original "AI slop" folder, not a laboratory-pure AI corpus; it includes marketplace-like assets. `sample (1).glb` is excluded as a byte-identical duplicate.
- The 5 clean controls are synthetic fixtures: three basic untextured scenes and two 1024px PBR textured controls. They prove the no-tag path and REPEAT/UV behavior, not production-asset readiness.
- The real LLM loop covers three files, not arbitrary production scenes. The repository also contains a controlled synthetic fixture loop; it is not the headline benchmark evidence.
- L3 sampling is capped by `MAX_GEOMETRY_TRIANGLES` (2,000,000) and `MAX_GRID_CELLS` (400,000); L4 heightfield is capped by `MAX_NAV_CELLS` (800,000). A skipped L3/L4 check is an ERROR, not a pass. `playable-level` uses a 0.30 m voxel/step specifically to fit 120 m scenes.
- Skinned and morph-target geometry is measured in bind/base pose and receives a warning. Vehicle clearance uses a circular footprint; body length, turning radius, and suspension are not simulated.
- The analyzer is memory-bounded. It refuses work when the estimated working set plus the safety reserve exceeds available memory; `--max-input-mib` controls the combined input cap, not host RAM.
- The literal `<100 ms` wall-clock target for a 0-byte GLB is not met on the benchmark Windows host: the final run measured 147-152 ms, which is essentially the Node process startup floor. The heavy `three`/`navcat`/validator imports are skipped on the fast L0 path.

## Development

```bash
npm install
npm run build
npm test
```

`npm test` uses real GLB fixtures, the real glTF Validator, and real navcat; only the host free-memory probe is pinned for deterministic CI. The benchmark runner and report generator are in `scripts/`.

## License

Apache License 2.0. See [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE).
