import { ValidationError, ValidationPipe } from '@nestjs/common';

import { AppException } from '@/common/exceptions/app.exception';

/** Flattens nested class-validator errors to { 'contact.email': 'message' }. */
export function flattenValidationErrors(
  errors: ValidationError[],
  parent = '',
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const err of errors) {
    const path = parent ? `${parent}.${err.property}` : err.property;
    if (err.constraints) {
      const first = Object.values(err.constraints)[0];
      if (first) out[path] = first;
    }
    if (err.children?.length) Object.assign(out, flattenValidationErrors(err.children, path));
  }
  return out;
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
    stopAtFirstError: true,
    exceptionFactory: (errors) =>
      AppException.validation('Some fields need attention', flattenValidationErrors(errors)),
  });
}
