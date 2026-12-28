import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';

import type { AppRequest } from '@/common/interfaces/request.interface';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service';
import type { AuditAction } from '@/modules/audit-logs/schemas/audit-log.schema';

const ACTIONS: Record<string, AuditAction> = {
  POST: 'create',
  PUT: 'update',
  PATCH: 'update',
  DELETE: 'delete',
};

/**
 * Records every successful admin write: who, what (entity + id), when, and the request id.
 * The body is never stored.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditLogsService) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx
      .switchToHttp()
      .getRequest<AppRequest & { method: string; path: string; params: Record<string, string> }>();
    const action = ACTIONS[req.method];
    // /api/v1/admin/<entity>/...
    const match = /\/admin\/([a-z0-9-]+)/.exec(req.path);
    if (!action || !match || !req.user) return next.handle();

    return next.handle().pipe(
      tap((result) => {
        const createdId =
          action === 'create' && result && typeof result === 'object' && 'id' in result
            ? String(result.id)
            : null;
        this.audit.record({
          admin: { id: req.user!.id, name: req.user!.name },
          action,
          method: req.method,
          path: req.path.slice(0, 300),
          entity: match[1],
          entityId: req.params?.id ?? createdId,
          requestId: req.id,
        });
      }),
    );
  }
}
