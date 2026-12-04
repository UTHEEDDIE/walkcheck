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
node ./dist/cli.js check ./scene.glb --profile smogport-slot-50x50 --out ./output
```

Agent mode:

```bash
node ./dist/cli.js profiles --json
node ./dist/cli.js check ./scene.glb --profile smogport-slot-50x50 --json --no-html --max-findings 25
node ./dist/cli.js mcp
```

After `npm link` or installation, use the `gatekeeper` binary directly:

```bash
gatekeeper check ./scene.glb --profile smogport-slot-50x50 --json --no-html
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

Returns exact profile IDs, bounds, budgets, required `SPAWN_`/`ZONE_` tags, agent settings and naming rules (`COLLISION_`, `DECOR_`, `FOLIAGE_`).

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
  "profile": "smogport-slot-50x50",
  "customProfilePath": null,
  "maxFindings": 25,
  "writeHtmlReport": false
}
```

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

Targets are capped to protect context: up to 10 node/material names and 5 texture labels. L4 findings also include nearest nodes when a position is available.

## Built-in Profiles

| ID | Asset | Bounds (m) | VRAM | Triangles | Tags |
|---|---|---:|---:|---:|---|
| `smogport-slot-50x50` | generic city slot | 50 × 30 × 50 | 48 MiB | 150,000 | `SPAWN_` ≥1, `ZONE_` ≥1 reachable |
| `smogport-street-slot-50x50` | outdoor street | 50 × 30 × 50 | 48 MiB | 150,000 | pedestrian + vehicle, connectors |
| `indie-interior` | building/interior | 25 × 12 × 25 | 64 MiB | 200,000 | optional `SPAWN_`/`ZONE_` |
| `webgl-room` | generic room | 25 × 12 × 25 | 64 MiB | 200,000 | optional `SPAWN_`/`ZONE_` |
| `prop-asset` | single prop | 10 × 10 × 10 | 32 MiB | 100,000 | `PIVOT_ROOT`, no walkability |

Custom profiles are strict JSON. Unknown keys are rejected; tag and agent rules cannot be silently ignored.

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
