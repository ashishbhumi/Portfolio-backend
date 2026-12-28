import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  type Type,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { map, type Observable } from 'rxjs';

import { Paginated } from '@/common/interfaces/paginated.interface';

/** Only fields marked @Expose() on the DTO leave the API. */
export function serialize<T>(dto: Type<T>, value: unknown): unknown {
  const one = (v: unknown) => plainToInstance(dto, v, { excludeExtraneousValues: true });
  if (value instanceof Paginated) return value.map(one);
  if (Array.isArray(value)) return value.map(one);
  if (value === null || value === undefined) return value;
  return one(value);
}

@Injectable()
export class SerializeInterceptor<T> implements NestInterceptor {
  constructor(private readonly dto: Type<T>) {}

  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(map((value: unknown) => serialize(this.dto, value)));
  }
}
