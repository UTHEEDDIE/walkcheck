<p align="center">
  <img src="assets/walkcheck-logo.svg" alt="Walkcheck logo" width="128" height="128">
</p>

# Walkcheck

<p align="center">
  <img src="walkcheck.jpg" alt="Walkcheck overview" width="100%">
</p>

**A local CLI and MCP tool for validating glTF 2.0 scenes used by AI agents, web engines, and game pipelines.**

Walkcheck checks file structure, resource budgets, scale, pivots, floors, and capsule reachability. Reports include machine-readable repair targets. Walkcheck does not upload scene files or use a cloud service or database.

```text
inspect -> check -> read targets/remediation -> fix -> check again
```

The CLI and local stdio MCP server use the same analyzer. In JSON mode, a clean report has no findings. A report with findings lists repair targets when the analyzer can identify them.

## Quick start

Requires Node.js 22.12 or newer.

```bash
npm install
npm run build

# Human-readable report and HTML viewer in ./output
node dist/cli.js check ./scene.glb --out ./output

# Agent loop: one JSON document on stdout, logs on stderr
node dist/cli.js check ./scene.glb --json --no-html --max-findings 25

# Use different profiles for props and large scenes
node dist/cli.js check ./chair.glb --profile game-prop --out ./output
node dist/cli.js check ./street.glb --profile playable-level --out ./output

# Discover exact profile IDs and budgets
node dist/cli.js profiles --json
```

Without `--profile` and without `walkcheck.config.json`, the default is **`playable-interior`**. It has no required gameplay tags.

After `npm link` or a global install, the `walkcheck` command is available:

```bash
walkcheck check ./scene.glb --json --no-html
walkcheck profiles --json
walkcheck mcp
```

### Run through npx after the npm release

The npm package is not published yet. Use the commands above to test this checkout. After version `0.1.0` is published, run Walkcheck without cloning the repository:

```bash
npx walkcheck@0.1.0 check ./scene.glb --profile playable-interior --out ./output
```

Agent contract: [`SKILL.md`](SKILL.md). Detailed setup: [`AGENTS.md`](AGENTS.md), [`docs/agent-setup.md`](docs/agent-setup.md), [`llms.txt`](llms.txt).

## Live demo

GitHub Pages serves a static demo at **https://utheeddie.github.io/walkcheck/**. The demo contains precomputed reports for the **Cesium Milk Truck** asset (CC BY 4.0, shown with Full materials), a blocked street with pedestrian and vehicle agents, and a narrow doorway. You can orbit the scenes, select findings, switch agents, and show the navmesh overlay.

The demo is static and does not upload or analyze files. The validator itself runs locally. The Pages workflow rebuilds `docs/` from the committed `test_models` scenes on every push to `main`; the same files can be generated locally with `npm run pages`. Third-party asset credit: [`test_models/ATTRIBUTION.md`](test_models/ATTRIBUTION.md).

## Optional: optimize, then validate

> "Use gltfpack / meshoptimizer to optimize your geometry and VRAM. Use Walkcheck to make sure your AI agents and artists didn't break the navmesh, leave 15-meter holes in the floor, or forget spawn points before shipping to the game engine."

Optimization is optional. Walkcheck validates any glTF 2.0 scene, raw or compressed. If a project needs smaller downloads or less VRAM, optimize a copy first, then validate the exact artifact that will ship. A common loop:

1. **Author or generate a raw `.glb`.**
2. **Optionally optimize a copy** with [`gltfpack` / meshoptimizer](https://github.com/zeux/meshoptimizer/tree/master/gltf) or [glTF Transform](https://gltf-transform.dev/): geometry compression, quantization, pruning, optional simplification, KTX2 or WebP textures.
3. **Validate the final artifact** with Walkcheck. An optimizer can make a scene smaller and faster, but it cannot tell you whether the result still has a navigable floor, reachable `SPAWN_`/`ZONE_` nodes, or whether it meets the required profile and production standards.

Use whichever optimizer fits the project. Neither one is required: the validator works without either, and only the optional `walkcheck optimize` wrapper uses the bundled gltfpack.

`walkcheck optimize` is a small gltfpack wrapper for convenience:

```bash
walkcheck optimize ./raw.glb --out ./optimized.glb
walkcheck check ./optimized.glb --profile playable-interior --json --no-html
```

The wrapper keeps named nodes, named materials and extras (`-kn -km -ke`), so tags such as `SPAWN_`, `ZONE_` and `CONNECTOR_` survive, and uses `-cc` meshopt compression by default. Optional controls:

```bash
# Simplify to 60% of the source triangle count, then validate.
walkcheck optimize ./raw.glb --out ./optimized.glb --simplify 0.6

# KTX2 texture compression requires a native gltfpack binary.
walkcheck optimize ./raw.glb --out ./optimized.glb --textures ktx2 --gltfpack /path/to/gltfpack
```

Or run an optimizer directly:

```bash
# gltfpack (MIT): meshopt compression, tags and extras preserved.
gltfpack -i ./raw.glb -o ./optimized.glb -cc -kn -km -ke

# glTF Transform (MIT): meshopt geometry plus KTX2 textures.
# KTX2 encoding requires KTX-Software on PATH.
npx @gltf-transform/cli optimize ./raw.glb ./optimized.glb \
  --compress meshopt --texture-compress ktx2 \
  --flatten false --join false --simplify false --palette false
```

`gltf-transform optimize` merges named nodes and palettes by default. Pass `--flatten false --join false --palette false` when `SPAWN_`/`ZONE_`/`CONNECTOR_` tags and named materials must survive, and keep `--simplify false` unless you have checked the result.

The npm `gltfpack` package is a WebAssembly build and supports geometry optimization, but **not** KTX2/WebP texture compression. Download a native binary from the meshoptimizer releases page for texture modes. Meshopt-compressed geometry (`-cc`) uses `EXT_meshopt_compression`; the engine needs a meshopt decoder, and the Walkcheck report viewer includes one. WebP output uses `EXT_texture_webp`, which current browsers and the report viewer support. KTX2 output requires `KHR_texture_basisu` in the engine; the built-in report viewer does not decode KTX2, so inspect the source scene or use WebP for browser previews. Walkcheck still validates geometry and walkability of KTX2 scenes, but texture metrics may be incomplete and the Khronos validator reports texture-format warnings.

Use simplification with care: it can close small openings, remove thin geometry or collapse named structures. Always run the L3/L4 checks on the optimized result, not only on the raw file. `gltfpack` and `gltf-transform` are MIT-licensed.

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
walkcheck check <scene.glb|scene.gltf> [options]
```

| Flag | Behavior |
|---|---|
| `-p, --profile <id|profile.json>` | Built-in/project profile ID or custom JSON profile. Default: `playable-interior`. |
| `--config <file>` | Project config. Default: `./walkcheck.config.json` when present. |
| `--max-triangles <count>` | Override the triangle budget for this check only. |
| `--max-draw-calls <count>` | Override the draw-call budget for this check only. |
| `--max-vram-mb <MiB>` | Override the estimated VRAM budget for this check only. |
| `--max-texture-size <pixels>` | Override the maximum texture dimension for this check only. |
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
walkcheck profiles --json
```

Lists built-in presets and profiles in `./walkcheck.profiles/`. JSON output includes `source` (`built-in` or `project`) and the effective values stored in each profile.

Create an editable project profile from a preset, then select it by ID:

```bash
walkcheck profile create desktop-prop --from game-prop
walkcheck profiles
walkcheck check ./model.glb --profile desktop-prop
```

`profile create` writes `walkcheck.profiles/desktop-prop.json` and refuses to replace an existing file unless `--force` is passed.

### `fix`

```bash
walkcheck fix <scene.glb> --out <fixed.glb> [--profile <id|profile.json>] [--config <file>] [--json]
```

`--out` is required. The input file is never modified. Safe fixes currently applied:

- absolute scale for negative-scale mesh nodes (`abs-scale`);
- root translation so the model bottom sits at Y=0 (`ground-align`);
- unused texture removal (`prune-texture`).

This is deliberately limited. It does not rewrite topology, decimate, invent UVs, or add gameplay tags.

### `optimize`

```bash
walkcheck optimize <scene.glb|scene.gltf> --out <optimized.glb|optimized.gltf> [options]
```

Runs a native or WebAssembly `gltfpack` binary on a copy of the scene and prints the compression result. The input is never modified. The command always keeps named nodes, named materials and extras (`-kn -km -ke`) so gameplay tags survive optimization.

| Flag | Behavior |
|---|---|
| `--out <file>` | Required optimized output path. |
| `--textures keep\|ktx2\|webp` | Keep textures (default), or compress with KTX2/BasisU or WebP. Texture modes require a native `gltfpack` binary. |
| `--simplify <ratio>` | Target triangle/point ratio greater than `0` and less than `1`. |
| `--gltfpack <path>` | Explicit native `gltfpack` binary path. |
| `--force` | Overwrite an existing output file. |
| `--verbose` | Show `gltfpack` statistics. |
| `--json` | Print a machine-readable result object. |

```bash
walkcheck optimize ./raw.glb --out ./optimized.glb --json
walkcheck check ./optimized.glb --profile playable-interior --json --no-html
```

The npm `gltfpack` dependency is a WebAssembly build and supports geometry optimization, not texture compression. For `--textures ktx2` or `--textures webp`, download a native binary from [meshoptimizer releases](https://github.com/zeux/meshoptimizer/releases) and put it on `PATH` or pass `--gltfpack`.

### `diff`

```bash
walkcheck diff before.json after.json [--json]
```

Compares two Walkcheck JSON reports and returns `fixed`, `remaining`, and `regressions` counts/lists. `INFO` findings are ignored. Truncated reports produce a warning because the comparison would be incomplete.

### `skill`, `--help`, `serve`, `mcp`

```bash
walkcheck skill          # print SKILL.md for an agent
walkcheck --help
walkcheck check --help
walkcheck serve ./output --scene ./scene.glb --no-open
walkcheck mcp
```

`serve` hosts the interactive report viewer and ZIP package on `localhost:4173`; scene/resource hashes are checked against `report.json`. `mcp` starts the local stdio server described below.

## Project config

Place `walkcheck.config.json` in the project root or pass `--config`. The CLI and MCP `check_scene` use the same project settings. Run `walkcheck setup` to create the file interactively, or edit the JSON directly. `walkcheck config` prints the resolved profile and the exact values that the next check will use.

| Key | Purpose |
|---|---|
| `extends` | Built-in profile ID or path to a custom profile. |
| `layers` | Selected layers, e.g. `["L0", "L1", "L2"]`. L3 and L4 share one walkability pass: selecting either runs both, so include both for full floor and navmesh coverage. |
| `budgets` | Partial overrides for triangle, draw-call, VRAM and texture-size limits. |
| `boundsMeters` | Partial overrides for scene size, pivot/ground tolerance and minimum model size. |
| `rules` | Per-rule severity and budget overrides. |
| `waivers` | Targeted exceptions by rule and optional node/material. |

L3/L4 require a profile with navigation agents. `game-prop`, `web-commerce` and `ai-raw-gate` do not define agents; use `playable-interior`/`playable-level`, or a project profile created from one of them, when you select L3 or L4.

Example (also in [`docs/walkcheck.config.example.json`](docs/walkcheck.config.example.json)):

```json
{
  "extends": "playable-interior",
  "layers": ["L0", "L1", "L2", "L3", "L4"],
  "budgets": {
    "maxTriangles": 180000,
    "maxTrianglesWarn": 120000,
    "maxDrawCalls": 96,
    "maxVramMB": 64,
    "maxTextureSize": 4096,
    "vramMode": "compressed-engine",
    "textureCompressionRatio": 4
  },
  "boundsMeters": {
    "maxX": 50,
    "maxY": 30,
    "maxZ": 50,
    "maxPivotOffsetMeters": 0.25,
    "maxGroundOffsetMeters": 0.25,
    "minLargestDimensionMeters": 4
  },
  "rules": {
    "L4_REQUIRED_NODES_MISSING": "error",
    "L3_SINGLE_SIDED_WALLS": "error",
    "L3_GRID_LIMIT": "error",
    "L4_GRID_LIMIT": "error"
  },
  "waivers": [
    {
      "rule": "L3_SINGLE_SIDED_WALLS",
      "node": "Flag_Banner_01",
      "reason": "Intentional double-sided banner; verified in-engine."
    }
  ]
}
```

The numbers above are examples, not recommendations. Choose values for the target engine, platform and scene budget. The project file is the persistent source of truth; `--max-*` flags override matching budgets for one check. If a budget appears in both `budgets` and the matching numeric `rules` field, validation stops with an explicit conflict error. CLI values take precedence over project-file values.

`rules` severity accepts `off`, `warn`, or `error`. Structural L0 errors are never waived or demoted: a config that targets `L0_*`/`GLTF_*` errors leaves the error in place so a malformed scene cannot become PASS. Budget overrides are validated:

- `L1_TRIANGLE_BUDGET.max` and `L1_DRAW_CALL_BUDGET.max`;
- `L1_VRAM_BUDGET.maxMB`, `.mode` (`raw-rgba8`, `compressed-engine`, `compressed-bptc`), `.ratio`;
- `L1_TEXTURE_SIZE.maxDim`.

`compressed-engine` uses a 4:1 estimate by default; `compressed-bptc` maps to the compressed mode with a 6:1 estimate. `raw-rgba8` is 1:1 with an explicit raw texture breakdown in the report. Unknown keys, invalid severities, and budget fields on the wrong rule are rejected instead of silently ignored.

`floorTagPrefixes` is a **profile** field (`walkabilityConfig.floorTagPrefixes`, default `["FLOOR_"]`), not a `walkcheck.config.json` key.

Memory guard environment variables:

| Variable | Default | Meaning |
|---|---:|---|
| `WALKCHECK_MEMORY_HEADROOM_MB` | `384` | Safety reserve kept free before analysis. |
| `WALKCHECK_WORKING_SET_MULTIPLIER` | `3` | Estimated working-set multiplier over input size. |

The CLI lazy-loads the analyzer, navcat, HTML renderer and report package. On the 8 GB benchmark host, `profiles --json` measured about 166-207 ms and `--help` about 230 ms; `npx` adds npm startup time. `check` only imports the heavy stack after the L0 preflight.

## Built-in profiles

Default: **`playable-interior`**. Built-in profile budgets are starter presets, not universal hardware limits. Copy a preset with `walkcheck profile create <id> --from <preset>`, or set project-specific budgets in `walkcheck.config.json`. Profiles are strict JSON; unknown fields are rejected.

| ID | Scope | Intended asset | Layers | Bounds (m) | VRAM | Triangles | Required tags |
|---|---|---|---|---|---|---|---|
| `web-commerce` | general | Web product/showroom | L0-L2 | 0-10 | 64 MiB raw RGBA8 | 100,000 | none |
| `game-prop` | general | Prop, furniture, vehicle | L0-L2 | 0-20 | 32 MiB compressed | 50,000 (WARN at 30,000) | none |
| `playable-interior` | general | Room/interior/compact building | L0-L4 | 4-50 | 48 MiB compressed | 150,000 | none |
| `playable-level` | general | Yard/street/city block/large map | L0-L4 | 10-120 | 128 MiB compressed | 350,000 | none |
| `ai-raw-gate` | general | Fresh AI scan before cleanup | L0-L2 | 0.05-20 | 32 MiB compressed | 50,000 | none |

Example-game contracts live in [`examples/custom/`](examples/custom/) and are not listed as open-source defaults. They remain loadable by explicit ID for one release with a stderr warning, but production projects should copy them into `walkcheck.profiles/<id>.json`:

| ID | Intended asset | Layers | Bounds (m) | Required tags |
|---|---|---|---|---|
| `smogport-slot-50x50` | Griftport/Smogport city slot | L0-L4 | 4-50 | `SPAWN_ >= 1`, reachable `ZONE_ >= 1` |
| `smogport-street-slot-50x50` | Griftport/Smogport street | L0-L4 | 4-50 | `SPAWN_`, `ZONE_`, connector routes |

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
| `L1_ORPHAN_RESOURCE` | WARN | Unused meshes, materials, textures, and accessors; targets carry indices (`mesh[i]`, `material[i]`, `texture[i]`, `accessor[i]`) plus `targets.resourceNames` and `remediation.action = "prune_resources"`. |
| `L1_DOUBLE_SIDED_HEAVY` | WARN | Double-sided surfaces totaling more than 2 m2 of world-space area across the scene; measured in m2 with node matrices, not local triangle percentage. |
| `L1_UV_OUT_OF_RANGE` | WARN | UVs outside [0,1] on a CLAMP_TO_EDGE axis (1e-3 tolerance), or exporter anomalies with absolute U/V over 100. REPEAT-tiled UVs above 1.0 are accepted. |
| `L1_ALPHA_BLEND_MATERIAL` | WARN | Large primitives (>= 500 triangles) using `BLEND`. |
| `L1_TEXTURE_NPOT` | WARN | Non-power-of-two texture dimensions. |
| `L1_TEXEL_DENSITY` | WARN | A 2048+ texture on a scene smaller than 2 m; likely wasted texel density. |
| `L1_MISSING_UV` | ERROR | A textured material on a primitive without TEXCOORD_0. |

The previous `L1_DOUBLE_SIDED_LARGE` diagnostic is now `L1_DOUBLE_SIDED_HEAVY`.

### L2 - space, scale, pivot, geometry

| Rule | Severity | What it catches |
|---|---|---|
| `L2_BOUNDS_X` / `L2_BOUNDS_Y` / `L2_BOUNDS_Z` | ERROR | Scene size exceeds the profile axis limit; `targets.nodeBounds` lists up to five largest contributing mesh nodes with path, world min/max and center, sorted by axis size. |
| `L2_BOUNDS_OUTLIER` | WARN | A small number of distant nodes inflate compact bounds; `targets.nodeBounds` lists the strongest outliers with path and world bounds. |
| `L2_SCALE_ANOMALY` | ERROR if below a nonzero minimum; WARN if absurdly large | Largest dimension below `minLargestDimensionMeters` or above `100 x` the profile maximum. `game-prop` and `web-commerce` set the lower bound to `0`, so a barrel or chair is never failed by this rule. |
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

L3 and L4 are one coupled walkability pass. Selecting either runs both; list both in `layers` to make that explicit. `checksPerformed` reports both when they run.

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
walkcheck mcp
```

Local stdio JSON-RPC; three tools:

| Tool | Purpose |
|---|---|
| `list_profiles` | Exact built-in and project profile IDs, `source`, `scope`, `useCase`, layers, bounds, budgets, tags, agents. |
| `check_scene` | Real validation with compact report, findings, targets, remediation; HTML off by default. |
| `inspect_scene_nodes` | Node names, world sizes, materials, triangle/instance counts, and tags without L4. |

After version `0.1.0` is published to npm, use this MCP client config:

```json
{
  "mcpServers": {
    "walkcheck": {
      "command": "npx",
      "args": ["--yes", "walkcheck@0.1.0", "mcp"]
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

`profile` defaults to `playable-interior`. `customProfilePath` takes precedence. Project config `extends` wins when no explicit profile is passed. The MCP process reads `walkcheck.config.json` from its working directory, same as the CLI.

MCP tool schemas use JSON Schema 2020-12 (`$schema: "https://json-schema.org/draft/2020-12/schema"`), the MCP SEP-1613 default. Before any compact JSON or MCP response leaves the process, every string taken from a scene is stripped of control characters, newlines, Markdown/XML tags and prompt-role prefixes, then truncated (96 characters for labels, 2000 for prose). `asset.extras` is never forwarded.

## Benchmark: fair profiles and the Smogport profile

The full generated report is [`benchmark_results/BENCHMARK_REPORT.md`](benchmark_results/BENCHMARK_REPORT.md). Raw data: [`benchmark_raw.json`](benchmark_results/benchmark_raw.json), strict raw: [`benchmark_results_strict/benchmark_raw.json`](benchmark_results_strict/benchmark_raw.json), CSV: [`benchmark_summary.csv`](benchmark_results/benchmark_summary.csv).

**Important scope note:** the final run uses **70 unique Group A/B files** (38 A, 32 B). The byte-identical `sample (1).glb` duplicate was deleted from the input set. Older drafts that quote 76 files, 71 scenes, or 68 tests are superseded; the figures below are recomputed from `benchmark_results/benchmark_raw.json` at code commit `e7e632c` (clean control run `e7e632c`). The benchmark keeps only scene-analysis evidence. Walkcheck self-test fixtures, contract probes, and repair-loop transcripts are not part of the published dataset.

A second, current-commit run adds **15 licensed Khronos glTF Sample Assets** as clean controls (`benchmark_results/clean_controls_raw.json`, inputs in `benchmark_controls/`). All 15 exit 0: 4 PASS and 11 WARN, with 0 REJECT. The control run uses `benchmark_controls/reference-profile.json`, a benchmark-only L0-L2 profile that disables pivot/ground alignment because those reference scans are not authored as grounded game props; budgets, scale, texture and material checks stay enabled. This is the honest control for "does a healthy textured PBR asset survive the gate?" without pretending a Khronos turntable scan is a game-ready prop.

### General profile results

| Run | Files | Khronos Validator pass | Walkcheck PASS/WARN | REJECT | L0 stops | Crash/timeout |
|---|---:|---:|---:|---:|---:|---:|
| Fair class (target-profile assignment) | 70 | 64 (91.4%) | 1 (1.4%) | 69 (98.6%) | 9 | 0 |
| Strict `smogport-slot-50x50` contract | 70 | 64 (91.4%) | 0 | 70 (100%) | 9 | 0 |

- 61/70 files reached L1-L4; 9 were cleanly stopped at L0.
- 63 fair-class REJECTs pass the Khronos validator and still fail target-class production checks.
- Under the strict Smogport contract, 34/70 files fail `L4_REQUIRED_NODES_MISSING` (68 missing required nodes in total) and 34 emit `L4_TAGS_MISSING`: the strict contract is a project gate, not a general quality score.
- The fair-class run assigns `game-prop` to 19 files, `playable-interior` to 21, and `playable-level` to 30 via [`scripts/benchmark_profiles.json`](scripts/benchmark_profiles.json).

### Group A vs Group B: different failure modes

Group A contains structured marketplace and human-authored scenes. Group B comes from a folder named `AI slop`; it contains AI-generated scenes and some marketplace assets, so it is not an AI-only dataset.

| Metric | Group A (38) | Group B (32) |
|---|---:|---:|
| Reached L1-L4 | 31 | 30 |
| Clean L0 stops | 7 | 2 |
| Khronos Validator pass | 34 (89.5%) | 30 (93.8%) |
| Median triangles (max) | 59,920 (2,500,000) | 75,264 (3,543,337) |
| Median draw calls (max) | 45 (1,357) | 14.5 (512) |
| Median compressed VRAM (max) | 47.6 MB (574.2 MB) | 18.2 MB (169.6 MB) |
| Median connected navmesh | 22.7% | 0% |
| Median check time | 2,785 ms | 2,289 ms |

Medians use rows that reached L1-L4; L0 stops are excluded from metric medians. Connected-navmesh medians use rows with a numeric value (9 Group A and 7 Group B rows have none).

| Signal (files with rule) | Group A | Group B |
|---|---:|---:|
| `L1_VRAM_BUDGET` | 31.6% | 21.9% |
| `L1_DRAW_CALL_BUDGET` | 34.2% | 18.8% |
| `L2_NEGATIVE_SCALE` | 5.3% | 0% |
| `L2_BOUNDS_*` / `L2_SCALE_ANOMALY` | 44.7% | 43.8% |
| `L2_DETACHED_CLUSTERS` | 5.3% | 0% |
| Any L4 walkability/reachability rule | 57.9% | 65.6% |
| UV/material traps (`L1_UV_OUT_OF_RANGE`, `L1_MISSING_UV`, `L1_ALPHA_BLEND_MATERIAL`, `L1_DOUBLE_SIDED_HEAVY`) | 73.7% | 28.1% |
| `L2_DEGENERATE_TRIANGLES` | 0% | 15.6% |
| `L1_TEXTURE_NPOT` or `L1_TEXEL_DENSITY` | 7.9% | 40.6% |
| `L3_SINGLE_SIDED_WALLS` | 13.2% | 25.0% |
| `L1_ORPHAN_RESOURCE` | 0% | 9.4% |
| `L3_FLOOR_HOLE` | 10.5% | 3.1% |
| `L1_TRIANGLE_BUDGET` | 26.3% | 40.6% |

The groups show different patterns. **Group A more often fails on export settings and budgets**, including VRAM, draw calls, scale, and detached geometry. **Group B more often fails on geometry and texture setup**, including degenerate triangles, texture dimensions, single-sided surfaces, unused resources, and normalized scale. Both groups often fail walkability checks.

`L1_UV_OUT_OF_RANGE` is already REPEAT-aware: tiled UVs above 1.0 on REPEAT samplers are not findings. The UV/material signal above counts only CLAMP-axis violations or |u|/|v| > 100 anomalies.

### Asset subset and report size

For this section, a scene is a row that reached L1-L4 and has `boundsMaxDimension` between 4 and 120 m. The final run includes **31 scenes**. An earlier draft used 28.

| Scene metric | Value |
|---|---:|
| Scenes | 31 |
| Median triangles | 50,912 |
| Median draw calls | 35 |
| Median compressed VRAM | 17.4 MB |
| Median connected navmesh | 70.6% |
| Median check time | 2,601 ms |
| Median raw report -> agent JSON tokens | 6,637 -> 3,539 (46.7% reduction) |
| Mean raw report -> agent JSON tokens | 14,533.8 -> 3,351.0 (76.9% reduction) |

Across all 61 OK scenes, the median raw report is 3,615 tokens and the compact agent report is 3,031 tokens (16.2% reduction); the largest agent report is 5,716 tokens. The extreme case `pack_-_low_poly_-_15_building.glb` goes from **25,726 -> 4,079 tokens (84.1% reduction)**.

### Reproducibility

- 99/99 tests pass (`npm test`); `npm run build` is clean.
- Each benchmark row stores a fresh Walkcheck report and an independent Khronos validator report under `_runs/`.
- The raw JSON and CSV are committed; the report is regenerated with `node scripts/build-fair-report.mjs`.
- Source models are not redistributed. The runner reads them from `input_files/structured_models` and `input_files/ai_slop`; the assignment file and per-file reports make the analysis reproducible with the same inputs.

## Limitations

- The strict A/B comparison uses `smogport-slot-50x50`, a game-specific 50 x 30 x 50 m contract requiring `SPAWN_`/`ZONE_`. Props, vehicles, and large maps do not fit that contract by design; the fair-class section reassigns them to `game-prop`/`playable-interior`/`playable-level`.
- Group B comes from the folder named `AI slop`. It contains AI-generated and marketplace assets, so it is not an AI-only dataset. `sample (1).glb` is excluded as a byte-identical duplicate.
- The source dataset is not part of the repository, so a third party cannot rerun the exact numbers without obtaining the same files. Raw per-file reports are published for inspection.
- L3 sampling is capped by `MAX_GEOMETRY_TRIANGLES` (2,000,000) and `MAX_GRID_CELLS` (400,000); L4 heightfield is capped by `MAX_NAV_CELLS` (800,000). A skipped L3/L4 check is an ERROR, not a pass. `playable-level` uses a 0.30 m voxel/step specifically to fit 120 m scenes.
- Skinned and morph-target geometry is measured in bind/base pose and receives a warning. Vehicle clearance uses a circular footprint; body length, turning radius, and suspension are not simulated.
- The analyzer is memory-bounded. It refuses work when the estimated working set plus the safety reserve exceeds available memory; `--max-input-mib` controls the combined input cap, not host RAM.

## Development

```bash
npm install
npm run build
npm test
```

`npm test` uses GLB fixtures, the Khronos glTF Validator, and navcat. CI pins the host free-memory probe. The benchmark runner and report generator are in `scripts/`.

## License

Apache License 2.0. See [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE).
