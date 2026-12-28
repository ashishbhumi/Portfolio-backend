import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { Observable, of, tap } from 'rxjs';

import { CACHE_PUBLIC_KEY } from '@/common/decorators/cache-public.decorator';
import { CacheService } from '@/core/cache/cache.service';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * 1. GET routes marked @CachePublic(): served from memory for the TTL (key = full URL).
 * 2. Any successful admin write: clears the cache, so edits show up immediately.
 * Runs inside TransformResponse, so cached data still gets a fresh envelope and requestId.
 */
@Injectable()
export class PublicCacheInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly cache: CacheService,
  ) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const res = ctx.switchToHttp().getResponse<Response>();

    if (WRITE_METHODS.has(req.method)) {
      if (!req.path.includes('/admin/')) return next.handle();
      return next.handle().pipe(tap(() => this.cache.clear()));
    }

    const ttl = this.reflector.get<number | undefined>(CACHE_PUBLIC_KEY, ctx.getHandler());
    if (req.method !== 'GET' || !ttl) return next.handle();

    const key = req.originalUrl;
    const hit = this.cache.get<unknown>(key);
    if (hit !== undefined) {
      res.setHeader('X-Cache', 'HIT');
      return of(hit);
    }
    res.setHeader('X-Cache', 'MISS');
    return next.handle().pipe(tap((value) => this.cache.set(key, value, ttl)));
  }
}
