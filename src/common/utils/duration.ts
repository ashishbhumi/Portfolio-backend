const UNITS: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };

/** "15m" → 900, "7d" → 604800, "3600" → 3600 (seconds). */
export function durationToSeconds(value: string): number {
  const m = /^(\d+)\s*([smhd])?$/.exec(value.trim());
  if (!m) throw new Error(`Invalid duration "${value}" (use e.g. 15m, 7d)`);
  return Number(m[1]) * (UNITS[m[2] ?? 's'] ?? 1);
}
