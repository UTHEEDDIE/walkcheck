---
name: walkcheck
description: Validate .glb and .gltf scenes locally. Find issues with file structure, budgets, scale, pivots, floors, navigation, and connector routes. Use Walkcheck after Blender or Three.js exports.
---

# Walkcheck agent skill

Walkcheck validates glTF 2.0 scenes on the local machine. Use it to check a scene after each export. It does not upload files.

Related references: [`AGENTS.md`](AGENTS.md) for the integration guide, [`llms.txt`](llms.txt) for a machine-readable index, and [`docs/agent-setup.md`](docs/agent-setup.md) for setup.

## The loop

1. `inspect_scene_nodes` (MCP) or the node checklist below to learn names and tags.
2. `check_scene` / `check --json` after every export.
3. Read severity, `targets`, `position`, `message`, `hint`.
4. Fix the listed nodes, materials, or textures in Blender or Three.js.
5. Export again and repeat until exit code `0`.

## CLI

```bash
node ./dist/cli.js profiles --json
node ./dist/cli.js setup
node ./dist/cli.js config
node ./dist/cli.js profile create desktop-prop --from game-prop
node ./dist/cli.js check ./scene.glb --json --no-html --max-findings 25
node ./dist/cli.js check ./chair.glb --profile game-prop --json --no-html
node ./dist/cli.js check ./chair.glb --max-triangles 120000 --max-draw-calls 40 --json --no-html
node ./dist/cli.js check ./street.glb --profile playable-level --json --no-html
node ./dist/cli.js optimize ./scene.glb --out ./optimized.glb
```

After version `0.1.0` is published to npm, use `npx walkcheck@0.1.0` in place of `node ./dist/cli.js`.

Default profile is `playable-interior`; it has no required `SPAWN_`/`ZONE_` tags. Built-in profiles are starter presets, not universal hardware budgets. Use `walkcheck setup` to create project-specific values, `walkcheck config` to inspect the effective settings, or pass one-check `--max-*` overrides.
Optimization is optional. `walkcheck optimize` wraps gltfpack; if the project uses gltfpack or glTF Transform, validate the optimized file as well as the raw export.
Use `game-prop` for furniture, vehicles and static props, `web-commerce` for
web product viewers, `playable-level` for 10–120 m locations, and `ai-raw-gate`
for a strict first pass on fresh AI-generated assets. The Smogport profiles are
example-game contracts and are never selected by default.

`--json` guarantees:

- stdout is exactly one JSON document;
- diagnostics and progress go to stderr;
- `walkableMesh.positions` and `walkableMesh.indices` are removed everywhere;
- `INFO` checks are omitted;
- findings are capped at `--max-findings` (default 25 with `--json`), ERROR first;
- `totalFindings` and `findingsTruncated` tell you whether more problems exist;
- a clean PASS returns `findings: []`, `totalFindings: 0`, `findingsTruncated: false`.

The same compact document is written to `report.json` in `--json` mode. `report.html` is only generated when `--no-html` is absent.

### Exit codes

| code | meaning | action |
| ---: | --- | --- |
| `0` | PASS | continue; with `--strict`/`--fail-on-warn`, WARN also returns `1` |
| `1` | REJECT or strict WARN | repair and rerun |
| `2` | launch error | fix path/profile/arguments; stdout is `{ "error": { "code", "message" } }` with `--json` |

Invalid file paths and unsupported extensions are launch errors (`2`). Malformed glTF content is a scene finding (`1`).

## CI and repair tools

```bash
walkcheck check scene.glb --format sarif --out ./reports
walkcheck check scene.glb --map ./reports/xray.svg --out ./reports
walkcheck diff before.json after.json
walkcheck fix scene.glb --out fixed.glb --safe
walkcheck skill
```

`--format sarif` writes a SARIF 2.1.0 report to `report.sarif`. `--map` writes a top-down SVG from the L4 walkable mesh. `fix` supports ground alignment, negative scale, and unused texture removal. It writes a new file and leaves the input unchanged.

## Project config

Place `walkcheck.config.json` in the project root (or pass `--config`). It can extend a built-in or project profile, select layers, override `budgets` and `boundsMeters`, set severity and waive intentional exceptions:

```json
{
  "extends": "playable-interior",
  "layers": ["L0", "L1", "L2"],
  "budgets": {
    "maxTriangles": 180000,
    "maxTrianglesWarn": 120000,
    "maxDrawCalls": 96,
    "maxVramMB": 64,
    "maxTextureSize": 4096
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
    "L4_REQUIRED_NODES_MISSING": "error"
  },
  "waivers": [{ "rule": "L3_SINGLE_SIDED_WALLS", "node": "Flag_Banner_01" }]
}
```

`off` removes a rule from the verdict, `warn` demotes it, `error` promotes it. Waivers only suppress the matching rule/target, never the whole layer. Structural L0 errors are never waived or demoted. L3 and L4 are coupled in one walkability pass: selecting either runs both, so list both in `layers` for explicit full coverage.

## Finding targets

Every actionable finding has a compact `targets` object:

- `nodeNames`: scene nodes to select in Blender;
- `materialNames`: materials to edit;
- `textureNames`: texture labels with index, `WxH`, and estimated MiB;
- `position`: world-space `[x, y, z]` for geometry and walkability problems.

Actionable findings also carry a structured `remediation` object, for example `{ "action": "decimate", "targetNodes": ["Object_35"], "current": 3543337, "limit": 150000 }` or `{ "action": "translate_root", "axis": "y", "deltaMeters": 4.8 }`. Use these parameters directly instead of parsing prose. Names are limited to 10 entries to protect the context window.

## Typical repairs

| rule | repair |
| --- | --- |
| `L1_TEXTURE_SIZE`, `L1_VRAM_BUDGET` | resize or remove the listed `textureNames`; check variant materials too |
| `L1_DRAW_CALL_BUDGET` | join primitives or reduce material splits on the listed nodes/materials |
| `L1_TRIANGLE_BUDGET` | decimate the largest meshes |
| `L1_UV_OUT_OF_RANGE` | set the sampler to REPEAT for tiling, or keep UVs in [0,1] for CLAMP_TO_EDGE |
| `L1_DOUBLE_SIDED_HEAVY` | disable doubleSided on the listed materials after fixing winding |
| `L1_ORPHAN_RESOURCE` | run the prune pass; targets include mesh/material/texture/accessor indices |
| `L2_DETACHED_CLUSTERS` | delete or move the listed stray node instances |
| `L2_BOUNDS_*`, `L2_SCALE_ANOMALY` | fix export scale or dimensions; inspect the listed largest nodes |
| `L2_NORMALIZED_AI_SCALE` | confirm units; rescale an AI asset from its normalized envelope to real meters |
| `L2_GROUND_ALIGNMENT`, `L2_PIVOT_*` | put the pivot at the bottom center; Y=0 contact |
| `L2_SKINNED_MESH_UNVERIFIED`, `L2_MORPH_TARGETS_UNVERIFIED` | verify deformation/collision in-engine |
| `L3_FLOOR_HOLE`, `L3_FLOOR_EDGE` | close the opening or add a wall/railing; inspect `position` |
| `L3_SINGLE_SIDED_WALLS` | add thickness/backfaces or enable double-sided on listed materials |
| `L4_ZONE_UNREACHABLE`, `L4_REQUIRED_NODE_UNREACHABLE` | fix the path/door/stairs to the listed node |
| `L4_BOTTLENECK` | widen the passage at `position` |
| `L4_CONNECTOR_ROUTE_UNREACHABLE` | align the listed connector nodes and their surface clearance |
| `L4_FALL_TRAP` | add a return route or guard the drop at `position` |
| `L4_SPAWN_NOT_ON_NAVMESH` | move the listed SPAWN_ onto the floor |

Scene tags:

Only the `example-game` Smogport profiles require these tags. General profiles
do not.

- `SPAWN_` start points (Smogport only);
- `ZONE_` reachable gameplay targets (Smogport only);
- `CONNECTOR_` slot edges (Smogport street only);
- `COLLISION_` keep-through-filter geometry;
- `DECOR_`, `FOLIAGE_` excluded from navmesh where the profile says so.

Run `node ./dist/cli.js profiles --json` for bounds, budgets and tag requirements. After the npm release, use `npx walkcheck@0.1.0 profiles --json`.

## MCP (local stdio, no network server)

Three compact tools; a clean check adds no INFO or render-mesh payload.

After version `0.1.0` is published to npm, configure the MCP client as follows:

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

For a source checkout use `node`, with the absolute path to `dist/cli.js` and `mcp`.

Tools:

- `list_profiles` — built-in and project profile IDs, `source`, `scope`, `useCase`, enabled layers, bounds, budgets and required tags.
- `check_scene` — `{ filePath, profile?, customProfilePath?, maxFindings?, writeHtmlReport? }`; returns `{ exitCode, report }` with no render meshes. HTML is off by default. `profile` accepts built-in or project profile IDs and defaults to `playable-interior`.
- `inspect_scene_nodes` — node names, world sizes, materials, triangle/instance counts and tags without L4.

For Blender MCP: export GLB, call `inspect_scene_nodes` to confirm names, call `check_scene`, edit the returned `targets`, export, repeat. Do not read `report.html` into context.
