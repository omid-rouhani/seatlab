import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { BaseExceptionFilter, HttpAdapterHost } from '@nestjs/core';
import type { Response } from 'express';
import { isRetryableDatabaseError } from './database-error.js';

@Catch()
export class DatabaseExceptionFilter extends BaseExceptionFilter {
  private readonly failureLogger = new Logger(DatabaseExceptionFilter.name);

  constructor(adapterHost: HttpAdapterHost) {
    super(adapterHost.httpAdapter);
  }

  override catch(error: unknown, host: ArgumentsHost): void {
    if (error instanceof HttpException) {
      super.catch(error, host);
      return;
    }

    if (!isRetryableDatabaseError(error)) {
      // Driver errors may embed SQL parameters; never pass them to the logger.
      this.failureLogger.error('Unhandled API request failure');
      super.catch(
        new HttpException(
          { statusCode: 500, message: 'Internal server error' },
          HttpStatus.INTERNAL_SERVER_ERROR,
        ),
        host,
      );
      return;
    }

    const response = host.switchToHttp().getResponse<Response>();
    response.setHeader('Retry-After', '1');
    response.setHeader('Cache-Control', 'no-store');
    response.status(503).json({
      statusCode: 503,
      code: 'DATABASE_BUSY',
      message:
        'Database operation is temporarily unavailable; retry with the same key',
    });
  }
}
