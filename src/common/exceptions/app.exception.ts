import { HttpException, HttpStatus } from '@nestjs/common';

import { ErrorCode } from './error-codes';

export type FieldErrors = Record<string, string>;

/**
 * The one exception type services throw.
 *   throw new AppException(ErrorCode.LEAD_NOT_FOUND, 'Lead not found', 404)
 */
export class AppException extends HttpException {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    status: number = HttpStatus.BAD_REQUEST,
    public readonly fields?: FieldErrors,
  ) {
    super({ code, message, fields }, status);
  }

  static notFound(message = 'Not found', code = ErrorCode.NOT_FOUND): AppException {
    return new AppException(code, message, HttpStatus.NOT_FOUND);
  }

  static unauthorized(message = 'Unauthorized', code = ErrorCode.UNAUTHORIZED): AppException {
    return new AppException(code, message, HttpStatus.UNAUTHORIZED);
  }

  static forbidden(
    message = 'You do not have access to this',
    code = ErrorCode.FORBIDDEN,
  ): AppException {
    return new AppException(code, message, HttpStatus.FORBIDDEN);
  }

  static conflict(message: string, fields?: FieldErrors): AppException {
    return new AppException(ErrorCode.CONFLICT, message, HttpStatus.CONFLICT, fields);
  }

  static validation(message: string, fields?: FieldErrors): AppException {
    return new AppException(ErrorCode.VALIDATION_ERROR, message, HttpStatus.BAD_REQUEST, fields);
  }
}
