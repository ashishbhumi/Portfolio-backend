import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { type Observable, tap } from 'rxjs';

/** Logs how long each handler took (debug level), and slow handlers as warnings. */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Handler');
  private static readonly SLOW_MS = 1000;

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const started = performance.now();
    const name = `${context.getClass().name}.${context.getHandler().name}`;
    return next.handle().pipe(
      tap({
        finalize: () => {
          const ms = Math.round(performance.now() - started);
          if (ms > LoggingInterceptor.SLOW_MS) this.logger.warn(`${name} took ${ms}ms`);
          else this.logger.debug(`${name} took ${ms}ms`);
        },
      }),
    );
  }
}
