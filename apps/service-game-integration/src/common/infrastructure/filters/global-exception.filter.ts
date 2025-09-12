import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

import { Response } from 'express';

import { ApiErrorResponse } from '../../application/interfaces/api-error-response.interface';
import { ApiErrorCode } from '../../domain/enums/api-error-codes.enum';
import { WtfApiException } from '../exceptions/api.exceptions';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly _logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    this._logger.debug('Exception caught', { exception });

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorResponse: ApiErrorResponse;

    if (exception instanceof WtfApiException) {
      // Handle our custom API exceptions
      status = exception.getStatus();
      errorResponse = exception.getResponse() as ApiErrorResponse;
      this._logger.debug('WTF API Exception handled', {
        errorCode: errorResponse.error.code,
        status,
      });
    } else if (exception instanceof HttpException) {
      // Handle built-in NestJS HTTP exceptions
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      errorResponse = {
        success: false,
        error: {
          code: this.getErrorCodeFromStatus(status),
          message: this.getMessageFromException(exceptionResponse),
          timestamp: new Date().toISOString(),
          documentation_url: `https://docs.wtf-games.com/errors/${this.getErrorCodeFromStatus(status)}`,
        },
        meta: {
          api_version: '1.0',
        },
      };

      // Handle validation errors specifically
      if (
        status === HttpStatus.BAD_REQUEST &&
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null &&
        'message' in exceptionResponse
      ) {
        const messages = Array.isArray((exceptionResponse as any).message)
          ? (exceptionResponse as any).message
          : [(exceptionResponse as any).message];
        (errorResponse as any).error.validation_errors = messages.map(
          (msg: string) => ({
            code: 'VALIDATION_ERROR',
            message: msg,
          }),
        );
      }

      this._logger.debug('HTTP Exception handled', {
        status,
        errorCode: errorResponse.error.code,
      });
    } else {
      // Handle unexpected errors
      this._logger.error('Unexpected error occurred', exception);

      errorResponse = {
        success: false,
        error: {
          code: ApiErrorCode.INTERNAL_SERVICE_ERROR,
          message: 'An unexpected error occurred',
          details:
            'Please try again later or contact support if the issue persists',
          timestamp: new Date().toISOString(),
          documentation_url: `https://docs.wtf-games.com/errors/${ApiErrorCode.INTERNAL_SERVICE_ERROR}`,
        },
        meta: {
          api_version: '1.0',
        },
      };
    }

    this._logger.debug('Sending error response', {
      status,
      errorCode: errorResponse.error.code,
      message: errorResponse.error.message,
    });
    response.status(status).json(errorResponse);
  }

  private getErrorCodeFromStatus(status: HttpStatus): ApiErrorCode {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ApiErrorCode.INVALID_REQUEST_FORMAT;
      case HttpStatus.UNAUTHORIZED:
        return ApiErrorCode.AUTHENTICATION_REQUIRED;
      case HttpStatus.FORBIDDEN:
        return ApiErrorCode.INSUFFICIENT_PRIVILEGES;
      case HttpStatus.NOT_FOUND:
        return ApiErrorCode.GAME_NOT_FOUND;
      case HttpStatus.SERVICE_UNAVAILABLE:
        return ApiErrorCode.RESOURCE_TEMPORARILY_UNAVAILABLE;
      default:
        return ApiErrorCode.INTERNAL_SERVICE_ERROR;
    }
  }

  private getMessageFromException(exceptionResponse: unknown): string {
    if (typeof exceptionResponse === 'string') {
      return exceptionResponse;
    }

    if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'message' in exceptionResponse
    ) {
      const message = (exceptionResponse as any).message;
      if (Array.isArray(message)) {
        return message[0];
      }
      return message;
    }

    return 'An error occurred';
  }
}
