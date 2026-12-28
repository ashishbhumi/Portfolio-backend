import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { map, type Observable } from 'rxjs';

import { RESPONSE_MESSAGE_KEY } from '@/common/decorators/response-message.decorator';
import { SKIP_TRANSFORM_KEY } from '@/common/decorators/skip-transform.decorator';
import type { ApiSuccess } from '@/common/interfaces/api-response.interface';
import { Paginated } from '@/common/interfaces/paginated.interface';
import type { AppRequest } from '@/common/interfaces/request.interface';

/** Wraps every handler result in the standard success envelope. */
@Injectable()
export class TransformResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(SKIP_TRANSFORM_KEY, targets))
      return next.handle();

    const message = this.reflector.getAllAndOverride<string | undefined>(
      RESPONSE_MESSAGE_KEY,
      targets,
    );
    const req = context.switchToHttp().getRequest<AppRequest>();

    return next.handle().pipe(
      map((value: unknown): ApiSuccess<unknown> => {
        const base = { success: true as const, ...(message ? { message } : {}) };
        const tail = { requestId: req.id, timestamp: new Date().toISOString() };
        if (value instanceof Paginated) {
          return { ...base, data: value.items, meta: value.meta, ...tail };
        }
        return { ...base, data: value ?? null, ...tail };
      }),
    );
  }
}
