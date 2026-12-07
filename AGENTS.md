# Walkcheck setup for agents

Walkcheck checks glTF 2.0 scenes locally. Claude Code, Codex, Cursor, Blender MCP, and shell-based agents can use it to inspect a scene, find problems, make repairs, and check the scene again.

```text
inspect -> check -> read targets -> fix -> check again
```

All analysis is local. Walkcheck has no upload, no database and no network MCP server.

Walkcheck validates a scene; it does not require an optimizer. If the project uses gltfpack, meshoptimizer or glTF Transform, validate a copy of the optimized artifact as well as the raw export. See [§3](#3-repair-loop).

---

## 1. Connect through MCP (recommended)

Walkcheck exposes three tools through a local stdio JSON-RPC server. A clean check returns no INFO findings or render meshes.

Build once:

```bash
npm install
npm run build
```

MCP client config for a checkout:

```json
{
  "mcpServers": {
    "walkcheck": {
      "command": "node",
      "args": ["C:/path/to/walkcheck/dist/cli.js", "mcp"]
    }
  }
}
```

After `npm link` or a global install, start the server with:

```bash
walkcheck mcp
```

After version `0.0.1` is published to npm, use this MCP client config:

```json
{
  "mcpServers": {
    "walkcheck": {
      "command": "npx",
      "args": ["--yes", "walkcheck@0.0.1", "mcp"]
    }
  }
}
```

### Exposed tools

| Tool | Purpose |
|---|---|
| `list_profiles` | Exact built-in and project profile IDs, `source`, bounds, budgets, agent settings and `SPAWN_`/`ZONE_`/`COLLISION_`/`DECOR_`/`FOLIAGE_` naming rules. |
| `check_scene` | Runs real glTF validation, metrics, L3 floor probes and L4 navmesh; returns a compact report with findings and repair targets. HTML is off by default. |
| `inspect_scene_nodes` | Returns node names, world sizes, materials, triangle/instance counts and tags without L4 or HTML. Use before/after editing to understand a scene quickly. |

`check_scene` parameters:

```json
{
  "filePath": "scene.glb",
  "profile": "playable-interior",
  "customProfilePath": null,
  "maxFindings": 25,
  "writeHtmlReport": false
}
```

`customProfilePath` takes precedence over `profile`. `writeHtmlReport: true` writes a full report next to the scene as `<name>.walkcheck.html`.

The tool result contains `exitCode` and `report`:

```json
{
  "exitCode": 1,
  "report": {
    "verdict": "REJECT",
    "findings": [
      {
        "ruleId": "L4_ZONE_UNREACHABLE",
        "severity": "ERROR",
        "position": [7, 0, 2],
        "targets": { "nodeNames": ["ZONE_back"] },
        "message": "A zone cannot be reached from the start point.",
        "hint": "Check passages, stairs, height changes, and surface continuity."
      }
    ],
    "totalFindings": 1,
    "findingsTruncated": false
  }
}
```

---

## 2. Use via CLI

If the agent has a shell tool, the CLI is enough:

```bash
node ./dist/cli.js profiles --json
node ./dist/cli.js check ./scene.glb --profile playable-interior --json --no-html --max-findings 25
```

After linking/installing:

```bash
walkcheck check ./scene.glb --profile playable-interior --json --no-html
```

`--json` contract:

- stdout is exactly one JSON document;
- logs and saved-file notices go to stderr;
- `walkableMesh` is removed from the top level and every `agentResults` entry;
- `INFO` findings are omitted;
- findings are ERROR first, then WARN, capped by `--max-findings`;
- `totalFindings` and `findingsTruncated` report what was omitted;
- `report.json` uses the same compact shape.

Exit codes:

| Code | Meaning | Agent action |
|---:|---|---|
| `0` | PASS | Continue |
| `1` | REJECT, or WARN with `--strict`/`--fail-on-warn` | Repair and rerun |
| `2` | Launch error | Fix path, profile or arguments; with `--json`, read `{ "error": { "code", "message" } }` |

Invalid input paths and unsupported extensions are launch errors (`2`). Malformed glTF content is a scene finding (`1`).

---

## 3. Repair loop

1. **Inspect once.** Call `inspect_scene_nodes` to learn node names, sizes, materials and tags. Do not parse `report.html`.
2. **Check after every export.** Use `check_scene` with `maxFindings: 25` or `check --json --no-html`.
3. **Read only actionable fields.** Use `severity`, `ruleId`, `position`, `targets`, `message`, `hint`.
4. **Select exact objects.** Prefer `targets.nodeNames`, `targets.materialNames`, `targets.textureNames`. If a target list is empty, use `position` and the hint.
5. **Fix and rerun.** Do not ask for a full HTML report unless a human needs it.
6. **If the project uses an optimizer, check the optimized copy again.** `walkcheck optimize` wraps gltfpack and preserves named nodes, materials and extras, but simplification and quantization can still close openings or move tags. Validate the optimized file, not only the raw export.

Clean PASS output is intentionally small: `findings: []`, `totalFindings: 0`, `findingsTruncated: false`.

---

## 4. Typical repairs

| Rule | Fix |
|---|---|
| `L1_TEXTURE_SIZE`, `L1_VRAM_BUDGET` | Resize/remove the listed textures; check variant materials too |
| `L1_DRAW_CALL_BUDGET` | Join primitives or reduce material splits on the listed nodes/materials |
| `L1_TRIANGLE_BUDGET` | Decimate the largest meshes |
| `L2_DETACHED_CLUSTERS` | Delete or move the listed stray instances |
| `L2_BOUNDS_*`, `L2_SCALE_ANOMALY` | Fix export scale or dimensions |
| `L2_GROUND_ALIGNMENT`, `L2_PIVOT_*` | Put the pivot at the bottom center; Y=0 contact |
| `L2_SKINNED_MESH_UNVERIFIED`, `L2_MORPH_TARGETS_UNVERIFIED` | Verify deformation and collision in-engine |
| `L3_FLOOR_HOLE`, `L3_FLOOR_EDGE` | Close the opening or add a wall/railing at `position` |
| `L3_SINGLE_SIDED_WALLS` | Add thickness/backfaces or enable double-sided on listed materials |
| `L4_ZONE_UNREACHABLE`, `L4_REQUIRED_NODE_UNREACHABLE` | Fix the path/door/stairs to the listed node |
| `L4_BOTTLENECK` | Widen the passage at `position` |
| `L4_CONNECTOR_ROUTE_UNREACHABLE` | Align the listed connector nodes and clearance |
| `L4_FALL_TRAP` | Add a return route or guard the drop |
| `L4_SPAWN_NOT_ON_NAVMESH` | Move the listed `SPAWN_` onto the floor |

Scene tags (the gameplay tags are optional for general profiles and required only by the example-game Smogport contracts):

- `SPAWN_` — agent starts (Smogport);
- `ZONE_` — reachable gameplay targets (Smogport);
- `CONNECTOR_` — slot edges and routes (Smogport street);
- `COLLISION_` — geometry that must survive small-object filtering;
- `DECOR_`, `FOLIAGE_` — excluded from navmesh where the profile says so.

---

## 5. Blender workflow

1. Export `.glb` from Blender.
2. `inspect_scene_nodes` to confirm object/material names.
3. `check_scene` with the target profile.
4. Edit the returned `targets` in Blender.
5. Export again and repeat until `exitCode: 0`.

To create a report for a person to view, set `writeHtmlReport: true`. Use the JSON result as agent input instead of the HTML report.

---

## 6. Profiles and rules

Run `list_profiles` or `walkcheck profiles --json` before generating a scene. The profile defines:

- `scope` (`general` or `example-game`) and `useCase`;
- enabled layers (`L0`–`L4`), bounds and budgets;
- required tags and reachability (empty for general profiles);
- agent radius, height, step, slope and passage width;
- voxel size, floor-sample step and navmesh build settings;
- geometry include/exclude prefixes.

The default is `playable-interior`. Built-in budgets are starter presets, not universal hardware requirements. Use `walkcheck setup` to create project-specific `walkcheck.config.json`, `walkcheck config` to inspect effective values, and `walkcheck profile create <id> --from <preset>` for a named editable profile. Check `--max-*` flags override matching budgets for one run. The default profile has no required `SPAWN_`/`ZONE_` tags. The Smogport profiles are example-game contracts and are never selected implicitly. Unknown profile/config keys are rejected.

---

## 7. Limitations

- Skinned/morph geometry is measured in bind/base pose and receives a warning.
- L3 floor sampling is shared from the first agent; L4 navmesh is per agent.
- `inspect_scene_nodes` sizes are world-space bind-pose bounds.
- Findings are capped for context; `position` and `targets` remain authoritative.
- The analyzer refuses to run when the host has insufficient free memory; close other applications or use a larger machine.

## License

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
