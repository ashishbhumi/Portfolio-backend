import { readMinutes } from './read-minutes.util';

describe('readMinutes', () => {
  it('is at least 1', () => {
    expect(readMinutes('')).toBe(1);
    expect(readMinutes('hello world')).toBe(1);
  });

  it('rounds up at 200 words per minute', () => {
    expect(readMinutes(Array(200).fill('word').join(' '))).toBe(1);
    expect(readMinutes(Array(201).fill('word').join(' '))).toBe(2);
    expect(readMinutes(Array(1000).fill('word').join(' '))).toBe(5);
  });

  it('ignores code blocks and markdown syntax', () => {
    const code = '```ts\n' + Array(1000).fill('x').join(' ') + '\n```';
    expect(readMinutes(`# Title\n\n${code}\n\n[a link](https://x.dev)`)).toBe(1);
  });
});
