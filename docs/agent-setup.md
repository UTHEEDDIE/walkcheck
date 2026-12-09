# Set up Walkcheck for agents

Use this guide to build and connect Walkcheck to Claude Code, Codex, Cursor, Blender MCP, or another agent with shell access. The steps run locally.

## 1. Build

```bash
git clone https://github.com/UTHEEDDIE/walkcheck.git
cd walkcheck
npm install
npm run build
```

Verify:

```bash
node ./dist/cli.js profiles --json
node ./dist/cli.js check ./test_models/02_room-clear-door.glb --profile playable-interior --json --no-html
```

The last command should exit `0` and print compact JSON without a `walkableMesh` field.

## 2. Link the binary (optional)

```bash
npm link
walkcheck --version
```

The `walkcheck` command is then available in the shell.

## Prepare the first npm release

The package version is `0.1.0`. Publishing is stage-only through npm Trusted Publishing (OIDC) from a signed `v*` tag and a protected `npm-release` environment; there is no long-lived npm token in this repository.

## 3. MCP client configuration

For a source checkout:

```json
{
  "mcpServers": {
    "walkcheck": {
      "command": "node",
      "args": ["C:/absolute/path/to/walkcheck/dist/cli.js", "mcp"]
    }
  }
}
```

After `npm link` or a global install:

```json
{
  "mcpServers": {
    "walkcheck": {
      "command": "walkcheck",
      "args": ["mcp"]
    }
  }
}
```

After version `0.1.0` is published to npm, you can use this config instead:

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

Restart the client, then call `list_profiles`, `inspect_scene_nodes` and `check_scene`.

## 4. Install the skill

Use [`SKILL.md`](../SKILL.md) directly in clients that load Agent Skills.

- Claude Code: copy `SKILL.md` into your skills directory, or point the client at this repository.
- Codex / Cursor / generic agents: add [`AGENTS.md`](../AGENTS.md) and [`llms.txt`](../llms.txt) to the project context, or copy them into the workspace.
- Do not paste `report.html` into context. Use `check_scene` or `check --json` only.

## 5. Smoke test

```bash
node ./dist/cli.js check ./test_models/03_room-tight-door.glb \
  --profile playable-interior --json --no-html --max-findings 5
```

Expected: exit `1`, `verdict: "REJECT"`, findings for `ZONE_back` and a bottleneck, each with `position` and `targets.nodeNames`.

A clean scene:

```bash
node ./dist/cli.js check ./test_models/02_room-clear-door.glb \
  --profile playable-interior --json --no-html
```

Expected: exit `0`, `findings: []`, `totalFindings: 0`, no `walkableMesh`.

## 6. Blender MCP loop

1. Export the scene as `.glb`.
2. `inspect_scene_nodes({ filePath })` to confirm object and material names.
3. `check_scene({ filePath, profile, maxFindings: 25 })`.
4. Select `targets.nodeNames` / `targets.materialNames` / `targets.textureNames` in Blender.
5. Fix the geometry or material.
6. Export and repeat until `exitCode: 0`.

To create an HTML report for a person to view, set `writeHtmlReport: true`. Walkcheck writes `<scene>.walkcheck.html` next to the scene.

## 7. Troubleshooting

- Exit `2` with `INPUT_UNREADABLE`: check the absolute path and file permissions.
- Exit `2` with `UNSUPPORTED_FORMAT`: use `.glb` or `.gltf`, not `.blend`, `.fbx` or a directory.
- Exit `2` with `PROFILE_ERROR`: run `profiles --json` and use an exact ID, or validate the custom JSON.
- `L0_MEMORY_BUDGET`: close other applications; the analyzer requires a 384 MiB safety reserve.
- MCP gets no tools: ensure the client uses stdio and `dist/cli.js` exists (`npm run build`).
