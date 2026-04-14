import {
  type ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

import * as Sentry from '@sentry/nestjs';
import { Request, Response } from 'express';

import { ApiErrorResponse, ValidationErrorResponse } from '../../application';
import { ApiErrorCode } from '../../domain';
import { WtfApiException } from '../exceptions';
import { LoggingHelper } from '../helpers';
import { SecurityService } from '../services';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly _logger = new Logger(GlobalExceptionFilter.name);
  private readonly _loggingHelper: LoggingHelper;
  private static readonly API_VERSION = '1.0';

  constructor(private readonly _securityService: SecurityService) {
    this._loggingHelper = new LoggingHelper({
      logger: this._logger,
      securityService: this._securityService,
    });
  }

  catch(exception: any, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { status, errorResponse } = this.buildErrorResponse(
      exception,
      request,
    );

    if (this.shouldReportToSentry(exception, status)) {
      Sentry.captureException(exception);
    }

    response.status(status).json(errorResponse);
  }

  private shouldReportToSentry(
    exception: unknown,
    status: HttpStatus,
  ): boolean {
    if (exception instanceof WtfApiException) {
      return status >= HttpStatus.INTERNAL_SERVER_ERROR;
    }
    if (exception instanceof HttpException) {
      return status >= HttpStatus.INTERNAL_SERVER_ERROR;
    }
    return true;
  }

  private buildErrorResponse(
    exception: any,
    request: Request,
  ): {
    status: HttpStatus;
    errorResponse: ApiErrorResponse | ValidationErrorResponse;
  } {
    this._logger.error(exception?.stack);

    if (exception instanceof WtfApiException) {
      return this.handleWtfApiException(exception);
    }

    this.logException(request);

    if (exception instanceof HttpException) {
      return this.handleHttpException(exception, request);
    }

    return this.handleGenericException();
  }

  private handleWtfApiException(exception: WtfApiException): {
    status: HttpStatus;
    errorResponse: ApiErrorResponse;
  } {
    return {
      status: exception.getStatus(),
      errorResponse: exception.getResponse() as ApiErrorResponse,
    };
  }

  private handleHttpException(
    exception: HttpException,
    request: Request,
  ): {
    status: HttpStatus;
    errorResponse: ApiErrorResponse | ValidationErrorResponse;
  } {
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    if (this.isValidationError(status, exceptionResponse)) {
      const messages = Array.isArray((exceptionResponse as any).message)
        ? (exceptionResponse as any).message
        : [(exceptionResponse as any).message];
      this._logger.warn(
        `${request.method} ${request.path} - ValidationError: ${JSON.stringify(messages)}`,
      );
    }

    const baseErrorResponse: ApiErrorResponse = {
      success: false,
      error: {
        code: this.getErrorCodeFromStatus(status),
        message: this.getMessageFromException(exceptionResponse),
        timestamp: new Date().toISOString(),
      },
      meta: {
        api_version: GlobalExceptionFilter.API_VERSION,
      },
    };

    if (this.isValidationError(status, exceptionResponse)) {
      return {
        status,
        errorResponse: this.createValidationErrorResponse(
          baseErrorResponse,
          exceptionResponse,
        ),
      };
    }

    return { status, errorResponse: baseErrorResponse };
  }

  private handleGenericException(): {
    status: HttpStatus;
    errorResponse: ApiErrorResponse;
  } {
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      errorResponse: {
        success: false,
        error: {
          code: ApiErrorCode.INTERNAL_SERVICE_ERROR,
          message: 'An unexpected error occurred',
          details:
            'Please try again later or contact support if the issue persists',
          timestamp: new Date().toISOString(),
        },
        meta: {
          api_version: GlobalExceptionFilter.API_VERSION,
        },
      },
    };
  }

  private isValidationError(
    status: HttpStatus,
    exceptionResponse: string | object,
  ): boolean {
    return (
      status === HttpStatus.BAD_REQUEST &&
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'message' in exceptionResponse
    );
  }

  private createValidationErrorResponse(
    baseResponse: ApiErrorResponse,
    exceptionResponse: any,
  ): ValidationErrorResponse {
    const messages = Array.isArray(exceptionResponse.message)
      ? exceptionResponse.message
      : [exceptionResponse.message];

    return {
      ...baseResponse,
      error: {
        ...baseResponse.error,
        validation_errors: messages.map((msg: string) => ({
          code: 'VALIDATION_ERROR',
          message: msg,
        })),
      },
    };
  }

  private logException(request: Request): void {
    const payload = {
      params: request.params,
      query: request.query,
      body: request.body,
    };

    this._loggingHelper.logHttpRequestIngress(
      {
        method: request.method,
        path: request.path,
      },
      payload,
    );
  }

  private getErrorCodeFromStatus(status: HttpStatus): ApiErrorCode {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ApiErrorCode.INVALID_REQUEST_FORMAT;
      case HttpStatus.UNAUTHORIZED:
        return ApiErrorCode.AUTHENTICATION_REQUIRED;
      case HttpStatus.FORBIDDEN:
        return ApiErrorCode.INSUFFICIENT_PRIVILEGES;
      case HttpStatus.SERVICE_UNAVAILABLE:
        return ApiErrorCode.RESOURCE_TEMPORARILY_UNAVAILABLE;
      default:
        return ApiErrorCode.INTERNAL_SERVICE_ERROR;
    }
  }

  private getMessageFromException(exceptionResponse: string | object): string {
    if (typeof exceptionResponse === 'string') {
      return exceptionResponse;
    }

    if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'message' in exceptionResponse
    ) {
      const message = (exceptionResponse as any).message;
      return Array.isArray(message) ? message[0] : message;
    }

    return 'An error occurred';
  }
}
