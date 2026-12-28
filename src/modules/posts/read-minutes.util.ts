export const WORDS_PER_MINUTE = 200;

/** Reading time for markdown: strips code fences, links and syntax, counts words, rounds up. */
export function readMinutes(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ') // code blocks read faster; don't count them
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ') // images
    .replace(/\[([^\]]*)]\([^)]*\)/g, '$1') // links → their text
    .replace(/[#>*_`~-]/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
