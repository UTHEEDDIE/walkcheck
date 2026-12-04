// Test-only memory probe used by CLI subprocess tests. Production keeps the
// real process.availableMemory() value and its safety reserve.
Object.defineProperty(process, 'availableMemory', { configurable: true, value: () => 2 * 1024 * 1024 * 1024 });
Object.defineProperty(process, 'constrainedMemory', { configurable: true, value: () => 0 });
