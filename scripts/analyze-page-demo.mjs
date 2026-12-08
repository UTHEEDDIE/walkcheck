#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { analyzeSceneFile } from '../dist/analysis.js';

const [scenePath, profile, reportPath] = process.argv.slice(2);
if (!scenePath || !profile || !reportPath) {
  throw new Error('Usage: analyze-page-demo.mjs <scene.glb> <profile> <report.json>');
}

const report = await analyzeSceneFile(scenePath, profile, { maxInputMiB: 256 });
await writeFile(reportPath, JSON.stringify(report));
