// The analyzer deliberately refuses to start when the host reports less than
// 512 MiB of free memory. Development and CI machines routinely run browsers,
// editors, and parallel workers, so the probe is not a stable test fixture.
// This shim affects only the test process; the real CLI still uses the live
// process.availableMemory() value.
Object.defineProperty(process, 'availableMemory', {
  configurable: true,
  value: () => 2 * 1024 * 1024 * 1024,
});
Object.defineProperty(process, 'constrainedMemory', {
  configurable: true,
  value: () => 0,
});
