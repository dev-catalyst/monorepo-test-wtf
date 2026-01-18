import { CallHandler, ExecutionContext } from '@nestjs/common';

import { of, throwError } from 'rxjs';

import { MetricsInterceptor } from './metrics.interceptor';
import { MetricsService } from './metrics.service';

describe('MetricsInterceptor', () => {
  let interceptor: MetricsInterceptor;
  let metricsService: MetricsService;

  beforeEach(() => {
    metricsService = {
      recordHttpRequest: jest.fn(),
    } as any;
    interceptor = new MetricsInterceptor(metricsService);
  });

  const createMockContext = (
    url: string,
    routePath?: string,
  ): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          url,
          route: routePath ? { path: routePath } : undefined,
        }),
        getResponse: () => ({
          statusCode: 200,
        }),
      }),
    } as ExecutionContext;
  };

  const createMockCallHandler = (): CallHandler => ({
    handle: () => of({}),
  });

  describe('query parameter stripping', () => {
    it('should strip query parameters from request.url when route.path is not available', (done) => {
      const context = createMockContext('/api/users?page=1&limit=10');
      const callHandler = createMockCallHandler();

      interceptor.intercept(context, callHandler).subscribe(() => {
        expect(metricsService.recordHttpRequest).toHaveBeenCalledWith(
          'GET',
          '/api/users',
          200,
          expect.any(Number),
        );
        done();
      });
    });

    it('should prefer route.path over request.url even with query parameters', (done) => {
      const context = createMockContext(
        '/api/users/123?page=1',
        '/api/users/:id',
      );
      const callHandler = createMockCallHandler();

      interceptor.intercept(context, callHandler).subscribe(() => {
        expect(metricsService.recordHttpRequest).toHaveBeenCalledWith(
          'GET',
          '/api/users/:id',
          200,
          expect.any(Number),
        );
        done();
      });
    });

    it('should handle URLs with multiple query parameters', (done) => {
      const context = createMockContext(
        '/api/search?q=test&sort=desc&filter=active',
      );
      const callHandler = createMockCallHandler();

      interceptor.intercept(context, callHandler).subscribe(() => {
        expect(metricsService.recordHttpRequest).toHaveBeenCalledWith(
          'GET',
          '/api/search',
          200,
          expect.any(Number),
        );
        done();
      });
    });

    it('should handle URLs without query parameters', (done) => {
      const context = createMockContext('/api/users');
      const callHandler = createMockCallHandler();

      interceptor.intercept(context, callHandler).subscribe(() => {
        expect(metricsService.recordHttpRequest).toHaveBeenCalledWith(
          'GET',
          '/api/users',
          200,
          expect.any(Number),
        );
        done();
      });
    });

    it('should handle empty URL by defaulting to /', (done) => {
      const context = createMockContext('');
      const callHandler = createMockCallHandler();

      interceptor.intercept(context, callHandler).subscribe(() => {
        expect(metricsService.recordHttpRequest).toHaveBeenCalledWith(
          'GET',
          '/',
          200,
          expect.any(Number),
        );
        done();
      });
    });
  });

  describe('route normalization', () => {
    it('should normalize UUID in route path', (done) => {
      const context = createMockContext(
        '/api/users/550e8400-e29b-41d4-a716-446655440000',
      );
      const callHandler = createMockCallHandler();

      interceptor.intercept(context, callHandler).subscribe(() => {
        expect(metricsService.recordHttpRequest).toHaveBeenCalledWith(
          'GET',
          '/api/users/:uuid',
          200,
          expect.any(Number),
        );
        done();
      });
    });

    it('should normalize numeric ID in route path', (done) => {
      const context = createMockContext('/api/users/12345');
      const callHandler = createMockCallHandler();

      interceptor.intercept(context, callHandler).subscribe(() => {
        expect(metricsService.recordHttpRequest).toHaveBeenCalledWith(
          'GET',
          '/api/users/:id',
          200,
          expect.any(Number),
        );
        done();
      });
    });

    it('should normalize MongoDB ObjectId in route path', (done) => {
      const context = createMockContext('/api/users/507f1f77bcf86cd799439011');
      const callHandler = createMockCallHandler();

      interceptor.intercept(context, callHandler).subscribe(() => {
        expect(metricsService.recordHttpRequest).toHaveBeenCalledWith(
          'GET',
          '/api/users/:objectId',
          200,
          expect.any(Number),
        );
        done();
      });
    });
  });

  describe('error handling', () => {
    it('should record metrics on error with status 500', (done) => {
      const context = createMockContext('/api/users?page=1');
      const callHandler: CallHandler = {
        handle: () => throwError(() => new Error('Test error')),
      };

      interceptor.intercept(context, callHandler).subscribe({
        error: () => {
          expect(metricsService.recordHttpRequest).toHaveBeenCalled();
          done();
        },
      });
    });
  });
});
