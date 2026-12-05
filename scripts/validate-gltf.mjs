#!/usr/bin/env node
/**
 * Independent L0 check used by the benchmark runner.
 *
 * This deliberately does NOT import Gatekeeper's analysis code. It runs the
 * Khronos gltf-validator directly against the file so that
 * `l0GlTFValidatorPassed` cannot be a hard-coded fallback or a copy of the
 * Gatekeeper verdict.
 */
import { readFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import validator from 'gltf-validator';

const file = process.argv[2];
if (!file) {
  process.stdout.write(`${JSON.stringify({ ok: false, error: 'missing file argument' })}\n`);
  process.exit(0);
}

const format = extname(file).toLowerCase() === '.gltf' ? 'gltf' : 'glb';
let externalResourceError = null;

try {
  const bytes = await readFile(file);
  const result = await validator.validateBytes(new Uint8Array(bytes), {
    uri: file,
    format,
    writeTimestamp: false,
    maxIssues: 1000,
    externalResourceFunction: format === 'gltf'
      ? async (uri) => {
        try {
          return await readFile(resolve(dirname(file), decodeURIComponent(uri)));
        } catch (error) {
          externalResourceError = error instanceof Error ? error.message : String(error);
          throw error;
        }
      }
      : undefined,
  });
  const messages = result.issues.messages.map((message) => ({
    code: message.code,
    severity: message.severity,
    pointer: message.pointer ?? null,
    message: message.message,
  }));
  process.stdout.write(`${JSON.stringify({
    ok: true,
    format,
    numErrors: result.issues.numErrors,
    numWarnings: result.issues.numWarnings,
    numInfos: result.issues.numInfos,
    numHints: result.issues.numHints,
    messages: messages.slice(0, 50),
    externalResourceError,
  })}\n`);
} catch (error) {
  process.stdout.write(`${JSON.stringify({
    ok: false,
    format,
    error: error instanceof Error ? error.message : String(error),
    externalResourceError,
  })}\n`);
}
