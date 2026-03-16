import { HttpException, HttpStatus, Logger } from '@nestjs/common';

import {
  ApiErrorDetail,
  ApiErrorResponse,
  ValidationErrorResponse,
} from '../../application';
import { ApiErrorCode } from '../../domain';

export class WtfApiException extends HttpException {
  private readonly _logger = new Logger(WtfApiException.name);

  constructor(
    errorCode: ApiErrorCode,
    message: string,
    statusCode: HttpStatus,
    details?: string,
    validationErrors?: ApiErrorDetail[],
  ) {
    const response: ApiErrorResponse | ValidationErrorResponse = {
      success: false,
      error: {
        code: errorCode,
        message,
        details,
        documentation_url: `https://docs.wtf-games.com/errors/${errorCode}`,
        timestamp: new Date().toISOString(),
        ...(validationErrors && { validation_errors: validationErrors }),
      },
      meta: {
        api_version: '1.0',
      },
    };

    super(response, statusCode);

    if (details) this._logger.error(details);
  }
}

export class AuthenticationException extends WtfApiException {
  constructor(errorCode: ApiErrorCode, message: string, details?: string) {
    super(errorCode, message, HttpStatus.UNAUTHORIZED, details);
  }
}

export class AuthorizationException extends WtfApiException {
  constructor(errorCode: ApiErrorCode, message: string, details?: string) {
    super(errorCode, message, HttpStatus.FORBIDDEN, details);
  }
}

export class ValidationException extends WtfApiException {
  constructor(message: string, validationErrors: ApiErrorDetail[]) {
    super(
      ApiErrorCode.INVALID_REQUEST_FORMAT,
      message,
      HttpStatus.BAD_REQUEST,
      undefined,
      validationErrors,
    );
  }
}

export class BusinessLogicException extends WtfApiException {
  constructor(errorCode: ApiErrorCode, message: string, details?: string) {
    super(errorCode, message, HttpStatus.BAD_REQUEST, details);
  }
}

export class ResourceNotFoundException extends WtfApiException {
  constructor(errorCode: ApiErrorCode, message: string, details?: string) {
    super(errorCode, message, HttpStatus.NOT_FOUND, details);
  }
}

export class ServiceUnavailableException extends WtfApiException {
  constructor(errorCode: ApiErrorCode, message: string, details?: string) {
    super(errorCode, message, HttpStatus.SERVICE_UNAVAILABLE, details);
  }
}

export class InternalServerException extends WtfApiException {
  constructor(errorCode: ApiErrorCode, message: string, details?: string) {
    super(errorCode, message, HttpStatus.INTERNAL_SERVER_ERROR, details);
  }
}

export class SessionExpiredException extends AuthenticationException {
  constructor() {
    super(
      ApiErrorCode.SESSION_EXPIRED,
      'Session has expired. Please start a new game session.',
    );
  }
}

export class EmergencyShutdownException extends ServiceUnavailableException {
  constructor(level: string, reason?: string) {
    const reasonPart = reason ? `, Reason: ${reason}` : '';
    super(
      ApiErrorCode.EMERGENCY_SHUTDOWN,
      'Service temporarily unavailable due to emergency shutdown',
      `Shutdown level: ${level}${reasonPart}`,
    );
  }
}

export class MaxConcurrentSessionsException extends BusinessLogicException {
  constructor(maxSessions: number) {
    super(
      ApiErrorCode.MAX_CONCURRENT_SESSIONS,
      `Maximum concurrent sessions (${maxSessions}) reached. Please close an existing session first.`,
    );
  }
}

export class AuthBlockedException extends WtfApiException {
  constructor(blockedUntil: string, reason: string) {
    super(
      ApiErrorCode.AUTHENTICATION_BLOCKED,
      'Access temporarily blocked due to repeated authentication failures.',
      HttpStatus.FORBIDDEN,
      `Blocked until: ${blockedUntil}. Reason: ${reason}`,
    );
  }
}

export class TooManyRequestsException extends WtfApiException {
  constructor() {
    super(
      ApiErrorCode.RATE_LIMIT_EXCEEDED,
      'Too many requests. Please slow down and try again.',
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
