import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

import { AppException } from '@/common/exceptions/app.exception';
import { codeForStatus, ErrorCode } from '@/common/exceptions/error-codes';
import type { ApiError } from '@/common/interfaces/api-response.interface';
import type { AppRequest } from '@/common/interfaces/request.interface';

import { mapMongoError } from './mongo-exception.filter';

/** Every error leaves the API in the same shape. Stack traces never do. */
@Catch()
@Injectable()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') throw exception;

    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<AppRequest>();
    if (res.headersSent) return;

    const { status, body } = this.toError(exception);
    const payload: ApiError = {
      success: false,
      error: body,
      requestId: req.id,
      timestamp: new Date().toISOString(),
    };

    const line = `${req.method} ${req.originalUrl} → ${status} ${body.code}`;
    if (status >= 500) {
      this.logger.error(
        `${line} [${req.id}]`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(`${line} [${req.id}]`);
    }

    res.status(status).json(payload);
  }

  private toError(exception: unknown): { status: number; body: ApiError['error'] } {
    const mongo = mapMongoError(exception);
    if (mongo) exception = mongo;

    if (exception instanceof AppException) {
      return {
        status: exception.getStatus(),
        body: {
          code: exception.code,
          message: exception.message,
          ...(exception.fields && Object.keys(exception.fields).length
            ? { fields: exception.fields }
            : {}),
        },
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      let message = exception.message;
      if (typeof response === 'object' && response && 'message' in response) {
        const m = response.message;
        message = Array.isArray(m) ? m.join(', ') : String(m);
      }
      if (status === 404 && message.startsWith('Cannot ')) message = 'Route not found';
      if (status === 400 && /JSON/.test(message) && !(exception instanceof AppException)) {
        message = 'Malformed JSON body';
      }
      if (status === 429) message = 'Too many requests, please try again shortly';
      return { status, body: { code: codeForStatus(status), message } };
    }

    // body-parser errors (bad JSON, too large) are plain errors with a status
    const withStatus = exception as { status?: number; type?: string } | null;
    if (withStatus && typeof withStatus.status === 'number' && withStatus.status < 500) {
      const status = withStatus.status;
      const message =
        withStatus.type === 'entity.too.large'
          ? 'Request body is too large'
          : withStatus.type === 'entity.parse.failed'
            ? 'Malformed JSON body'
            : 'Bad request';
      return { status, body: { code: codeForStatus(status), message } };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: { code: ErrorCode.INTERNAL, message: 'Something went wrong on our side' },
    };
  }
}
