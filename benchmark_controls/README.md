# Clean PBR controls

These 15 files are licensed Khronos glTF Sample Assets used only as healthy-control rows in the benchmark matrix. The raw run is committed at `benchmark_results/clean_controls_raw.json`; the binaries are not committed and are fetched from the pinned manifest:

```bash
npm run controls:fetch
npm run controls:verify
```

`manifest.json` stores the exact SHA-256 for every file. `reference-profile.json` is a benchmark-only L0-L2 profile: it disables pivot/ground alignment because these reference scans are not authored as grounded game props, while keeping budgets, scale, texture and material checks. It is not a built-in Walkcheck profile and is not selected implicitly.

Run only the controls:

```bash
npx tsx scripts/run-benchmark.ts --a <empty-dir> --b <empty-dir> --clean-dir benchmark_controls --out benchmark_results_controls --max-findings 1000
```

## Attribution

All files come from [KhronosGroup/glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) and are distributed under the license stated in each model directory. The models retain their original copyright and license notices. See the upstream `LICENSE.md` and `README.md` next to each model.
