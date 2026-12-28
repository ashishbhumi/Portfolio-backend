import { stripUnsafeKeys } from './sanitize.pipe';

describe('stripUnsafeKeys', () => {
  it('drops $ and dotted keys at any depth', () => {
    expect(
      stripUnsafeKeys({ email: { $gt: '' }, 'a.b': 1, ok: [{ $where: 'x', keep: 1 }] }),
    ).toEqual({
      email: {},
      ok: [{ keep: 1 }],
    });
  });

  it('drops prototype-pollution keys', () => {
    const input = JSON.parse('{"__proto__":{"admin":true},"name":"x"}') as unknown;
    const out = stripUnsafeKeys(input) as Record<string, unknown>;
    expect(out).toEqual({ name: 'x' });
    expect(({} as Record<string, unknown>).admin).toBeUndefined();
  });

  it('leaves primitives, dates and buffers alone', () => {
    const d = new Date();
    expect(stripUnsafeKeys('$x')).toBe('$x');
    expect(stripUnsafeKeys(d)).toBe(d);
    expect(stripUnsafeKeys(null)).toBeNull();
  });
});
