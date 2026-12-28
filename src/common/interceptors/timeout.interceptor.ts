import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  RequestTimeoutException,
} from '@nestjs/common';
import { catchError, type Observable, throwError, timeout, TimeoutError } from 'rxjs';

export const REQUEST_TIMEOUT_MS = 10_000;

/** Fails a request that takes longer than 10s with a 408 instead of hanging. */
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  constructor(private readonly ms = REQUEST_TIMEOUT_MS) {}

  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      timeout(this.ms),
      catchError((err: unknown) =>
        throwError(() =>
          err instanceof TimeoutError ? new RequestTimeoutException('Request timed out') : err,
        ),
      ),
    );
  }
}
