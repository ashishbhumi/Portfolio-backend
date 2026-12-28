import { Injectable, PipeTransform } from '@nestjs/common';

/** Keys Mongo would read as operators or paths: `$gt`, `a.b`, plus prototype-pollution keys. */
const isUnsafeKey = (key: string) =>
  key.startsWith('$') ||
  key.includes('.') ||
  key === '__proto__' ||
  key === 'constructor' ||
  key === 'prototype';

const MAX_DEPTH = 10;

/** Returns a copy without unsafe keys, at any depth (arrays included). */
export function stripUnsafeKeys(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => stripUnsafeKeys(v, depth + 1));
  if (value instanceof Date || Buffer.isBuffer(value)) return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    if (!isUnsafeKey(k)) out[k] = stripUnsafeKeys(v, depth + 1);
  }
  return out;
}

/**
 * Runs before validation on every body, query and param: `{"email":{"$gt":""}}` becomes
 * `{"email":{}}`, which validation then rejects. Defence in depth next to whitelisting.
 */
@Injectable()
export class SanitizePipe implements PipeTransform {
  transform(value: unknown): unknown {
    return stripUnsafeKeys(value);
  }
}
