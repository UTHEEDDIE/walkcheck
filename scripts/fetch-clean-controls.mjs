#!/usr/bin/env node
/**
 * Fetch the 15 licensed Khronos glTF Sample Assets used as clean controls.
 * The binaries are intentionally not committed; the manifest pins their SHA-256.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = resolve(ROOT, 'benchmark_controls');
const manifest = JSON.parse(await readFile(resolve(DIR, 'manifest.json'), 'utf8'));
const verifyOnly = process.argv.includes('--verify-only');
await mkdir(DIR, { recursive: true });

let failed = false;
for (const entry of manifest) {
  const target = resolve(DIR, entry.file);
  let bytes = null;
  try {
    bytes = await readFile(target);
  } catch {
    if (verifyOnly) {
      console.error(`missing ${entry.file}`);
      failed = true;
      continue;
    }
  }
  if (!bytes) {
    const url = `https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/${entry.file.replace(/\.glb$/, '')}/glTF-Binary/${entry.file}`;
    process.stdout.write(`fetch ${entry.file}\n`);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${entry.file}: HTTP ${response.status}`);
    bytes = Buffer.from(await response.arrayBuffer());
    await writeFile(target, bytes);
  }
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (entry.sha256 && digest !== entry.sha256) {
    console.error(`${entry.file}: SHA-256 mismatch (${digest})`);
    failed = true;
  } else {
    process.stdout.write(`ok ${entry.file} ${bytes.length} bytes\n`);
  }
}
if (failed) process.exit(1);
