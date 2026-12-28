import { HttpStatus } from '@nestjs/common';
import { Error as MongooseError, mongo } from 'mongoose';

import { AppException } from '@/common/exceptions/app.exception';
import { ErrorCode } from '@/common/exceptions/error-codes';

/**
 * Turns database errors into clean API errors:
 *   duplicate key 11000 → 409 CONFLICT (+ fields), CastError → 400, ValidationError → 400.
 * Called by AllExceptionsFilter, the only global filter, so ordering stays predictable.
 */
export function mapMongoError(error: unknown): AppException | null {
  if (error instanceof mongo.MongoServerError && error.code === 11000) {
    const keys = Object.keys((error.keyValue as Record<string, unknown> | undefined) ?? {});
    const fields = Object.fromEntries(keys.map((k) => [k, 'Already exists']));
    return AppException.conflict(
      keys.length ? `${keys.join(', ')} already exists` : 'Already exists',
      fields,
    );
  }
  if (error instanceof MongooseError.CastError) {
    return new AppException(
      ErrorCode.BAD_REQUEST,
      `Invalid value for ${error.path}`,
      HttpStatus.BAD_REQUEST,
      {
        [error.path]: 'Invalid value',
      },
    );
  }
  if (error instanceof MongooseError.ValidationError) {
    const fields = Object.fromEntries(Object.entries(error.errors).map(([k, v]) => [k, v.message]));
    return AppException.validation('Some fields need attention', fields);
  }
  return null;
}
