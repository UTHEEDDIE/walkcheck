/**
 * Scene files are untrusted input. Node, mesh, material and texture names can
 * contain newlines, Markdown, XML/HTML tags or role markers that would be
 * interpreted as instructions once the compact report reaches an LLM agent.
 *
 * This module is deliberately conservative: it removes control characters and
 * markup from every string in the agent-facing payload, flattens prose to one
 * line and truncates labels. Raw `extras` objects are never forwarded.
 */

const CONTROL_AND_BIDI = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\u202a-\u202e\u2060-\u206f\ufeff]/g;
const HTML_TAG = /<\/?[a-z][^>]*>/gi;
const CODE_FENCE = /```+/g;
const ROLE_PREFIX = /(^|\s)(system|assistant|developer|user)\s*:/gi;
const MARKDOWN_LINK = /!?\[([^\]]*)\]\([^)]*\)/g;
const INLINE_CODE = /`+/g;

const LABEL_KEYS = new Set([
  'nodeName', 'nodeNames', 'materialName', 'materialNames', 'textureName', 'textureNames',
  'imageName', 'imageNames', 'resourceNames', 'targetNodes', 'targetMaterials', 'targetTextures',
  'targetResources', 'targetImages', 'name', 'mesh', 'path', 'filePath', 'uri', 'source',
  'profile', 'profileName', 'ruleId',
]);
const PROSE_KEYS = new Set(['message', 'hint', 'note', 'description', 'useCase']);

export const AGENT_LABEL_LIMIT = 96;
export const AGENT_PROSE_LIMIT = 2000;

export function sanitizeUntrustedText(value: unknown, maxLength = AGENT_LABEL_LIMIT): string {
  let text = typeof value === 'string' ? value : String(value ?? '');
  text = text.normalize('NFC')
    .replace(CONTROL_AND_BIDI, ' ')
    .replace(CODE_FENCE, ' ')
    .replace(HTML_TAG, ' ')
    .replace(MARKDOWN_LINK, '$1')
    .replace(INLINE_CODE, '')
    .replace(ROLE_PREFIX, '$1')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!text) return '';
  const limit = Number.isFinite(maxLength) && maxLength > 0 ? Math.floor(maxLength) : AGENT_LABEL_LIMIT;
  if (text.length > limit) text = `${text.slice(0, Math.max(1, limit - 1))}…`;
  return text;
}

function sanitizeValue(value: unknown, key: string, depth: number): unknown {
  if (typeof value === 'string') {
    const limit = PROSE_KEYS.has(key) ? AGENT_PROSE_LIMIT : LABEL_KEYS.has(key) ? AGENT_LABEL_LIMIT : 240;
    return sanitizeUntrustedText(value, limit);
  }
  if (typeof value !== 'object' || value === null) return value;
  if (depth > 12) return null;
  if (Array.isArray(value)) {
    const limit = key.endsWith('Names') || key === 'targets' ? AGENT_LABEL_LIMIT : 240;
    return value.map((item) => (
      typeof item === 'string' ? sanitizeUntrustedText(item, limit) : sanitizeValue(item, key, depth + 1)
    ));
  }
  const record = value as Record<string, unknown>;
  const output: Record<string, unknown> = {};
  for (const [childKey, childValue] of Object.entries(record)) {
    // glTF `asset.extras` and arbitrary `extras` are never part of the compact
    // contract. Dropping them here guarantees a later producer cannot leak them.
    if (childKey === 'extras' || childKey === 'asset') continue;
    output[childKey] = sanitizeValue(childValue, childKey, depth + 1);
  }
  return output;
}

/** Return a deep, agent-safe copy of a report/tool payload. */
export function sanitizeForAgent<T>(value: T): T {
  return sanitizeValue(value, '', 0) as T;
}
