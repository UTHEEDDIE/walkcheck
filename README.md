# Gatekeeper

**Agent-friendly local validation for game-ready glTF 2.0 scenes — CLI, compact JSON, repair targets, and a minimal stdio MCP server.**

Gatekeeper checks scene structure, budgets, scale, pivot placement, floor holes, navmesh reachability, connector routes and fall traps. It returns the exact node, material and texture names an agent needs to repair, so the loop stays local:

```text
inspect -> check -> repair targets -> fix -> check again
```

No uploads, no database, no network MCP server. The CLI and the MCP server call the same core analyzer.

## Why Gatekeeper

- **Built for agent loops.** `--json` prints exactly one JSON document; diagnostics go to `stderr`; render-only mesh arrays are removed.
- **Repair targets, not vague findings.** Findings carry `position`, `targets.nodeNames`, `targets.materialNames`, and `targets.textureNames`.
- **Token-aware.** `--max-findings` defaults to 25 in JSON mode, `totalFindings` reports the real count, and `INFO` checks are omitted from compact output. A clean PASS is small.
- **Real headless checks.** Khronos glTF Validator, glTF Transform, Recast/navcat navigation, Three.js BVH floor and wall probes.
- **Local by design.** No telemetry, no external URLs from scenes, no cloud dependency.
- **Apache-2.0.** Explicit patent grant and trademark protection for studio and B2B use.

## Quickstart

Requires Node.js 22.12 or newer.

```bash
npm install
npm run build
node ./dist/cli.js check ./scene.glb --out ./output
```

Without `--profile` and without `gatekeeper.config.json`, the default is the neutral
`playable-interior` profile. It does not require `SPAWN_`, `ZONE_`, `FLOOR_` or any
other game-specific tag. Choose a more specific profile when you know the asset class:

```bash
node ./dist/cli.js check ./chair.glb --profile game-prop --out ./output
node ./dist/cli.js check ./block.glb --profile playable-level --out ./output
```

Agent mode:

```bash
node ./dist/cli.js profiles --json
node ./dist/cli.js check ./scene.glb --json --no-html --max-findings 25
node ./dist/cli.js mcp
```

After `npm link` or installation, use the `gatekeeper` binary directly:

```bash
gatekeeper check ./scene.glb --json --no-html
gatekeeper profiles --json
gatekeeper mcp
```

## Agent Integration Files

| File | Purpose |
|---|---|
| [`SKILL.md`](SKILL.md) | Compact Agent Skill with the full repair loop, CLI/MCP commands, exit codes and common fixes |
| [`AGENTS.md`](AGENTS.md) | Detailed integration guide for Claude Code, Codex, Cursor, Blender MCP and shell-based agents |
| [`llms.txt`](llms.txt) | Machine-readable repository map, commands, JSON contract and MCP schema |
| [`docs/agent-setup.md`](docs/agent-setup.md) | Step-by-step setup and smoke test |
| [`GUIDE.md`](GUIDE.md) | Human operator guide for the CLI, Windows client, viewer, ZIP package and troubleshooting |

## CLI Contract

### `check`

```bash
gatekeeper check <scene.glb|scene.gltf> \
  --profile <id|profile.json> \
  --json \
  --no-html \
  --max-findings 25 \
  --out ./output
```

`--json` guarantees:

- stdout is valid JSON and nothing else;
- stderr carries logs and the saved-file notice;
- `walkableMesh` is removed from the top level and every `agentResults` entry;
- `INFO` findings are omitted;
- `totalFindings` and `findingsTruncated` describe actionable findings;
- the saved `report.json` uses the same compact shape.

Exit codes:

| Code | Meaning |
|---:|---|
| `0` | PASS |
| `1` | REJECT; or WARN with `--strict` / `--fail-on-warn` |
| `2` | Launch error: unreadable input, unsupported format, unknown profile, invalid argument |

With `--json`, launch errors are:

```json
{ "error": { "code": "INPUT_UNREADABLE", "message": "The scene file could not be read." } }
```

### `profiles`

```bash
gatekeeper profiles --json
```

Returns exact profile IDs plus machine-readable metadata for agents:

- `id`, `scope` (`general` or `example-game`), `useCase`;
- `enabledLayers` (`L0`–`L4`);
- `boundsRangeMeters` and `requiredNodePrefixes`;
- `vramMode`, budgets, agent settings and naming rules (`COLLISION_`, `DECOR_`, `FOLIAGE_`).

### `serve`

```bash
gatekeeper serve ./output --scene ./scene.glb
```

Serves the interactive HTML viewer and ZIP export on `localhost:4173`. Scene and resource hashes are verified against `report.json`; external scene URLs are blocked.

### `mcp`

```bash
gatekeeper mcp
```

Starts a local stdio JSON-RPC MCP server. It registers three lightweight tools:

| Tool | Purpose |
|---|---|
| `list_profiles` | Profile IDs, bounds, budgets, tag rules and agent parameters |
| `check_scene` | Full validation with compact report, findings, targets; HTML off by default |
| `inspect_scene_nodes` | Node names, world sizes, materials, triangles/instances and tags without L4 |

MCP client configuration:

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

For a source checkout use:

```json
{
  "mcpServers": {
    "gatekeeper": {
      "command": "node",
      "args": ["C:/path/to/walkcheck/dist/cli.js", "mcp"]
    }
  }
}
```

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

`profile` is optional and defaults to `playable-interior`. Project config
`extends` still wins when no explicit profile is passed.

## Finding Targets

```json
{
  "ruleId": "L4_ZONE_UNREACHABLE",
  "layer": "L4",
  "severity": "ERROR",
  "measured": "ZONE_back",
  "limit": "complete path from the start point",
  "position": [7, 0, 2],
  "targets": {
    "nodeNames": ["ZONE_back"],
    "materialNames": [],
    "textureNames": []
  },
  "message": "A zone cannot be reached from the start point.",
  "hint": "Check passages, stairs, height changes, and surface continuity."
}
```

Targets are capped to protect context: up to 10 node/material names and 5 texture labels. `L1_ORPHAN_RESOURCE` is the exception: it lists every prunable mesh/material/texture with its index. `L2_BOUNDS_X/Y/Z` list the largest contributing mesh nodes. `L4_REQUIRED_NODES_MISSING` intentionally has no nearest-mesh target because the required node does not exist yet; its coordinate is in `remediation.suggestedPosition`.

## Built-in Profiles

Default profile: **`playable-interior`**. It works on a plain room with no custom tags.

| ID | Scope | Asset class | Layers | Bounds (m) | VRAM | Triangles | Required tags |
|---|---|---|---|---|---|---|---|
| `web-commerce` | general | Web product / showroom | L0–L2 | 0.05–10 | 64 MiB raw RGBA8 | 100,000 | none |
| `game-prop` | general | Prop, furniture, vehicle | L0–L2 | 0.1–20 | 32 MiB compressed | 50,000 (WARN at 30,000) | none |
| `playable-interior` | general | Room, interior, compact building | L0–L4 | 4–50 | 48 MiB compressed | 150,000 | none |
| `playable-level` | general | Yard, street, city block, large map | L0–L4 | 10–120 | 128 MiB compressed | 350,000 | none |
| `ai-raw-gate` | general | Fresh AI scan before cleanup | L0–L2 | 0.05–20 | 32 MiB compressed | 50,000 | none |
| `smogport-slot-50x50` | example-game | Griftport/Smogport city slot | L0–L4 | 4–50 | 48 MiB compressed | 150,000 | `SPAWN_` ≥1, reachable `ZONE_` ≥1 |
| `smogport-street-slot-50x50` | example-game | Griftport/Smogport street template | L0–L4 | 4–50 | 48 MiB compressed | 150,000 | `SPAWN_`, `ZONE_`, `CONNECTOR_` routes |

`playable-level` uses a 0.30 m voxel and a 0.30 m floor-sample step so a 120 m scene fits the L3/L4 grid instead of stopping at `L3_GRID_LIMIT`/`L4_GRID_LIMIT`.

Config layer selection treats L3 and L4 as one coupled walkability pass: include both to run it, or omit both to skip it. `checksPerformed` reports both when they run.

Legacy IDs `prop-asset`, `indie-interior` and `webgl-room` are resolved as aliases to `game-prop`, `playable-interior` and `web-commerce`; they are not listed as separate built-ins.

Custom profiles are strict JSON. Unknown keys are rejected; tag and agent rules cannot be silently ignored. Project configs use `extends` to inherit a built-in profile and then override layers, budgets, severities and waivers:

```json
{
  "extends": "playable-interior",
  "layers": ["L0", "L1", "L2"],
  "rules": { "L1_VRAM_BUDGET": { "mode": "compressed-bptc", "maxMB": 64 } },
  "waivers": [{ "rule": "L3_SINGLE_SIDED_WALLS", "node": "Flag_Banner_01" }]
}
```

## Validation Layers

| Layer | Checks |
|---|---|
| **L0** | File/resource safety, Khronos glTF 2.0 validation, local resource containment, size and memory guards |
| **L1** | Triangles, draw calls, unique materials/textures, texture size, variant materials, VRAM estimate |
| **L2** | World bounds, scale anomalies, ground/pivot alignment, detached clusters, connector positions/directions |
| **L3** | Floor holes, unguarded raised edges, single-sided wall backing, sampled floor surfaces |
| **L4** | Per-agent navmesh, connectivity, zone/objective reachability, connector routes, bottlenecks, fall traps |

Draco and meshopt compression are decoded. Normalized `KHR_mesh_quantization` positions are decoded before measurement. Skinned and morph-target scenes receive explicit warnings because bounds and walkability are measured in bind/base pose.

## Reports

`check` writes:

- `report.json` — machine-readable report; compact in `--json` mode;
- `report.md` — repair-oriented Markdown with findings and targets;
- `report.html` — interactive Three.js viewer with mesh overlays, findings, agent selector and ZIP export button (unless `--no-html`).

The ZIP package is streamed by `serve` only on request and includes the HTML, JSON, Markdown, Windows launcher and source scene/resources.

## Limits

- Input is limited to 256 MiB by default, configurable up to 8192 MiB with `--max-input-mib`.
- A single `.glb` cannot exceed 4 GiB by format.
- The analyzer keeps the scene in memory. It refuses work when the estimated working set plus a 384 MiB safety reserve exceeds available memory.
- Browser preview is limited to 512 MiB.
- L3 floor sampling is shared from the first agent; L4 navmesh is built per agent.
- Vehicle clearance uses a circular footprint; body length, turning radius and suspension are not simulated.

## Development

```bash
npm install
npm run build
npm test
```

`npm test` serializes test files because the analyzer's memory guard is intentionally conservative. The functional tests use real GLB files, the real glTF Validator and real navcat; only the host free-memory probe is pinned for deterministic CI.

## License

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
