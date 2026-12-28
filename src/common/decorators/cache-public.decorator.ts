import { SetMetadata } from '@nestjs/common';

export const CACHE_PUBLIC_KEY = 'cache:public-ttl';
export const PUBLIC_CACHE_TTL_MS = 60_000;

/** Cache this public GET in memory (default 60 s). Any successful admin write clears the cache. */
export const CachePublic = (ttlMs = PUBLIC_CACHE_TTL_MS) => SetMetadata(CACHE_PUBLIC_KEY, ttlMs);
