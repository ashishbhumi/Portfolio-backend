import type { Types } from 'mongoose';

/** `{ _id, ...rest }` → `{ id, ...rest }` for API responses. */
export function withId<T extends { _id: Types.ObjectId | string }>(
  doc: T,
): Omit<T, '_id'> & { id: string } {
  const { _id, ...rest } = doc;
  return { id: _id.toString(), ...rest };
}

/**
 * Flattens a nested partial into Mongo `$set` dotted paths, one level deep per section,
 * so PATCH `{ availability: { status } }` only touches availability.status.
 * Arrays and non-plain values are set whole.
 */
export function toDottedSet(
  input: Record<string, unknown>,
  prefix = '',
  depth = 1,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    const isPlain =
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.getPrototypeOf(value) !== Date.prototype;
    if (isPlain && depth > 0)
      Object.assign(out, toDottedSet(value as Record<string, unknown>, path, depth - 1));
    else out[path] = value;
  }
  return out;
}
