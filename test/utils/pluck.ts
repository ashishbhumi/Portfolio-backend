/** Typed helper for response arrays: pluck(res.body.data, 'slug'). */
export function pluck<K extends string>(items: unknown, key: K): unknown[] {
  return (items as Record<K, unknown>[]).map((item) => item[key]);
}
