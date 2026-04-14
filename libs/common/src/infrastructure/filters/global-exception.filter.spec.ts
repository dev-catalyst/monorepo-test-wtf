import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';

import * as Sentry from '@sentry/nestjs';

import { ApiErrorCode } from '../../domain';
import { WtfApiException } from '../exceptions';
import { SecurityService } from '../services';
import { GlobalExceptionFilter } from './global-exception.filter';

jest.mock('@sentry/nestjs', () => ({
  captureException: jest.fn(),
}));

describe('GlobalExceptionFilter', () => {
  let filter: GlobalExceptionFilter;
  let statusMock: jest.Mock;
  let jsonMock: jest.Mock;
  let host: ArgumentsHost;

  const buildHost = (
    request: Partial<{
      method: string;
      path: string;
      params: unknown;
      query: unknown;
      body: unknown;
    }> = {},
  ) => {
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    return {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          path: '/x',
          params: {},
          query: {},
          body: {},
          ...request,
        }),
        getResponse: () => ({ status: statusMock }),
      }),
    } as unknown as ArgumentsHost;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    filter = new GlobalExceptionFilter({} as SecurityService);
    host = buildHost();
  });

  it('does not report WtfApiException with 4xx status to Sentry', () => {
    const exception = new WtfApiException(
      ApiErrorCode.INVALID_REQUEST_FORMAT,
      'bad',
      HttpStatus.BAD_REQUEST,
    );

    filter.catch(exception, host);

    expect(Sentry.captureException).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(jsonMock).toHaveBeenCalledWith(exception.getResponse());
  });

  it('reports WtfApiException with 5xx status to Sentry', () => {
    const exception = new WtfApiException(
      ApiErrorCode.INTERNAL_SERVICE_ERROR,
      'boom',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );

    filter.catch(exception, host);

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledWith(exception);
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('returns validation response for HttpException BAD_REQUEST with message array, no Sentry', () => {
    const exception = new HttpException(
      { message: ['field A invalid', 'field B invalid'] },
      HttpStatus.BAD_REQUEST,
    );

    filter.catch(exception, host);

    expect(Sentry.captureException).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);

    const body = jsonMock.mock.calls[0][0];
    expect(body.success).toBe(false);
    expect(body.error.code).toBe(ApiErrorCode.INVALID_REQUEST_FORMAT);
    expect(body.error.validation_errors).toEqual([
      { code: 'VALIDATION_ERROR', message: 'field A invalid' },
      { code: 'VALIDATION_ERROR', message: 'field B invalid' },
    ]);
  });

  it('returns plain error response for non-validation HttpException, no Sentry', () => {
    const exception = new HttpException('nope', HttpStatus.UNAUTHORIZED);

    filter.catch(exception, host);

    expect(Sentry.captureException).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);

    const body = jsonMock.mock.calls[0][0];
    expect(body.error.code).toBe(ApiErrorCode.AUTHENTICATION_REQUIRED);
    expect(body.error.message).toBe('nope');
    expect(body.error.validation_errors).toBeUndefined();
  });

  it('reports HttpException with 5xx status to Sentry', () => {
    const exception = new HttpException(
      'fail',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );

    filter.catch(exception, host);

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledWith(exception);
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('reports generic Error as 500 to Sentry', () => {
    const exception = new Error('kaboom');

    filter.catch(exception, host);

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledWith(exception);
    expect(statusMock).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);

    const body = jsonMock.mock.calls[0][0];
    expect(body.success).toBe(false);
    expect(body.error.code).toBe(ApiErrorCode.INTERNAL_SERVICE_ERROR);
  });
});
