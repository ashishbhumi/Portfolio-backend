import { Injectable } from '@nestjs/common';

interface Entry {
  value: unknown;
  expiresAt: number;
}

/**
 * Tiny in-memory TTL cache for public GET responses.
 * One process, small data: a Map is enough. Swap for Redis if the API scales out.
 */
@Injectable()
export class CacheService {
  private readonly store = new Map<string, Entry>();
  static readonly MAX_ENTRIES = 500;

  get<T>(key: string): T | undefined {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt <= Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value as T;
  }

  set(key: string, value: unknown, ttlMs: number): void {
    if (this.store.size >= CacheService.MAX_ENTRIES) {
      // Drop the oldest entry (Map keeps insertion order).
      const first = this.store.keys().next().value;
      if (first !== undefined) this.store.delete(first);
    }
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  /** Admin writes call this: every public page may show the changed item. */
  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}
