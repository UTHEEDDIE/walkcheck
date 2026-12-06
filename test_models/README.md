# Walkcheck test scenes

These small GLB scenes are fixtures for the CLI and viewer. Most are locally generated; `11_cesium-milk-truck.glb` is a ready-made Khronos sample used by the GitHub Pages demo. The third-party asset and its license are listed in [`ATTRIBUTION.md`](ATTRIBUTION.md).

| File | Select this profile | What it exercises |
| --- | --- | --- |
| `01_prop-box.glb` | `prop-asset` | L0-L2 budgets, meter scale, and `PIVOT_ROOT`; L3/L4 stay off. |
| `02_room-clear-door.glb` | `indie-interior` | A room with a passable doorway and reachable `SPAWN_`/`ZONE_`. |
| `03_room-tight-door.glb` | `indie-interior` | A narrow doorway for pedestrian width and reachability findings. |
| `04_street-clear.glb` | `smogport-street-slot-50x50` | Pedestrian and vehicle navmeshes plus four correctly placed connectors. |
| `05_street-blocked.glb` | `smogport-street-slot-50x50` | A wall across the street so connector routes should fail. |
| `06_empty.glb` | any profile | Empty file; the CLI should stop at L0 and return a JSON report. |
| `07_null.gltf` | any profile | Valid JSON `null` root; should be rejected at L0 without crashing. |
| `08_malformed.gltf` | any profile | Incomplete JSON; should be rejected at L0 without crashing. |
| `09_room-small-mesh.glb` | `indie-interior` | Small untagged mesh; verifies auto-cull warning and persisted filter metrics. |
| `11_cesium-milk-truck.glb` | `game-prop` | Ready-made Khronos sample with PBR textures; used in the Pages demo. |

`11_cesium-milk-truck.glb` is a static Pages fixture; the script below regenerates the `01`-`09` scenes and leaves it untouched.

Regenerate them after changing the fixture geometry from the `walkcheck` folder:

```powershell
$env:WALKCHECK_WRITE_DEMOS = '1'
npm.cmd run demo:models
if ($LASTEXITCODE -ne 0) { throw 'Demo scene generation failed.' }
Remove-Item Env:WALKCHECK_WRITE_DEMOS
```
