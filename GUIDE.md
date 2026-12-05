# Gatekeeper Operator Guide

This guide covers installation, the Windows client, CLI usage, report interpretation, the local viewer and packaging. For agent integration see [`AGENTS.md`](AGENTS.md), [`SKILL.md`](SKILL.md) and [`llms.txt`](llms.txt).

## Requirements

- Node.js 22.12 or newer
- Windows, macOS or Linux
- No GPU required for validation; the HTML viewer uses WebGL

## Install and build

```bash
npm install
npm run build
```

Run the CLI:

```bash
node ./dist/cli.js check ./scene.glb --profile playable-interior --out ./output
```

After `npm link`, use `gatekeeper` directly.

## Windows client

Launch `walkcheck-client.bat` or `walkcheck-launch.vbs`.

- Choose a `.glb`/`.gltf`, a profile, an output folder and an optional input-size cap.
- **Check scene** runs the CLI and shows the verdict, metrics and findings.
- **Open report** starts the local viewer and opens `report.html`.
- **Open folder** opens the output directory.
- The input-size setting is stored in `.walkcheck-settings.json` next to the client.
- The Windows client UI currently uses Russian labels; CLI output, reports and agent-facing JSON are English.

If startup fails, check `%TEMP%\walkcheck-client-startup.log`.

## CLI

```bash
gatekeeper check <scene> --profile <id|file.json> [options]
gatekeeper profiles [--json]
gatekeeper serve <output-dir> [--scene <scene>] [--no-open]
gatekeeper mcp
```

Useful `check` options:

| Option | Meaning |
|---|---|
| `--out <dir>` | Output directory, default `./output` |
| `--max-input-mib <N>` | Combined scene/resource cap, 1–8192, default 256 |
| `--json` | One compact JSON document on stdout; logs on stderr |
| `--no-html` | Do not write `report.html` |
| `--max-findings <N>` | Cap returned findings; default 25 with `--json` |
| `--strict`, `--fail-on-warn` | Exit 1 on WARN as well as REJECT |

Exit codes: `0` PASS, `1` REJECT/strict WARN, `2` launch error.

## Profiles

The default profile is `playable-interior`. Built-in profiles:

- `web-commerce` — single product/showroom asset, L0–L2, raw RGBA8 VRAM;
- `game-prop` — furniture, vehicle or static prop, L0–L2;
- `playable-interior` — room/interior/compact building, L0–L4, no required tags;
- `playable-level` — street/city block/large map, L0–L4, 10–120 m;
- `ai-raw-gate` — strict first pass on fresh AI-generated assets, L0–L2;
- `smogport-slot-50x50` — example-game city slot with `SPAWN_`/`ZONE_`;
- `smogport-street-slot-50x50` — example-game street slot with pedestrian/vehicle routes.

Legacy IDs `prop-asset`, `indie-interior` and `webgl-room` resolve as aliases. Copy a built-in JSON profile or use `extends` in `gatekeeper.config.json` to customize bounds, budgets, layers, severities and waivers. Unknown fields are rejected so typos do not disappear silently.

## Reports

`check` writes:

| File | Contents |
|---|---|
| `report.json` | Machine-readable report; compact in `--json` mode |
| `report.md` | Repair report with findings, positions and targets |
| `report.html` | Interactive Three.js viewer with navmesh overlay and marker navigation |

The JSON report contains:

- verdict and profile identity;
- metrics: triangles, draw calls, materials, textures, VRAM estimate, bounds;
- findings with severity, rule ID, measured value, limit, position, targets, message and hint;
- per-agent navigation metrics and walkable mesh in full reports;
- SHA-256 of the scene and external resources.

Agent mode removes render meshes and INFO findings, caps findings and adds `totalFindings`/`findingsTruncated`.

## HTML viewer

Open `report.html` directly, or use `serve` for the full experience:

```bash
gatekeeper serve ./output --scene ./scene.glb
```

Viewer features:

- X-Ray navmesh overlay per selected agent;
- profile slot box;
- clickable error/warning markers with camera focus;
- fit scene / fit slot;
- PNG X-Ray card and 5-second WebM orbit recording;
- ZIP download from the local server.

The server binds `127.0.0.1:4173`, verifies scene/resource hashes, blocks external scene URLs and validates the `Host` header. The browser preview is limited to 512 MiB.

## ZIP package

ZIP export requires the local server started with `--scene`. It streams the HTML, JSON, Markdown, Windows launcher and source scene/resources with ZIP64 and backpressure. It is never created automatically.

Open the packaged report with `Open report.bat`; Node.js 22.12+ must be in `PATH`.

## Limits and safety

- Input cap default 256 MiB, maximum 8192 MiB.
- A single `.glb` cannot exceed 4 GiB by format.
- The analyzer keeps the scene in memory and requires a 384 MiB free-memory reserve.
- Browser preview is separate and limited to 512 MiB.
- Only local scene resources inside the scene folder are read; absolute, remote and escaping paths are rejected.
- Draco and meshopt compression are decoded; normalized quantization is decoded before measurement.

## Troubleshooting

| Symptom | Action |
|---|---|
| `L0_MEMORY_BUDGET` | Close other applications; reduce the scene or use a larger machine |
| `INPUT_UNREADABLE` | Check the path and permissions |
| `UNSUPPORTED_FORMAT` | Use `.glb` or `.gltf` |
| `PROFILE_ERROR` | Use an exact built-in ID or validate the custom JSON |
| Viewer cannot load the scene | Re-run `serve` with `--scene`; check the 512 MiB preview limit |
| ZIP button returns 404 | Start `serve` with `--scene` |
| ZIP returns 409 | Re-run analysis; the scene or a resource changed |

## Development

```bash
npm run build
npm test
```

## License

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
