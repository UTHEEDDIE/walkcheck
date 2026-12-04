import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['./tests/setup-memory.ts'],
    // analysis.ts intentionally refuses work when the host has less than 512 MiB
    // of free memory. Parallel vitest workers hold large BVH/navmesh sets at the
    // same time and can push a valid machine below that reserve. Running test
    // files one at a time keeps the suite deterministic without weakening the
    // production safety check.
    fileParallelism: false,
  },
});
