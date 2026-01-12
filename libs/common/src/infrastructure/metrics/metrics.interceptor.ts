import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';

import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import { MetricsService } from './metrics.service';

/**
 * Interceptor that records HTTP request duration metrics
 */
@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = (Date.now() - startTime) / 1000; // Convert to seconds
          this.metricsService.recordHttpRequest(
            request.method,
            this.normalizeRoute(request.route?.path || request.url),
            response.statusCode,
            duration,
          );
        },
        error: () => {
          const duration = (Date.now() - startTime) / 1000; // Convert to seconds
          this.metricsService.recordHttpRequest(
            request.method,
            this.normalizeRoute(request.route?.path || request.url),
            response.statusCode || 500,
            duration,
          );
        },
      }),
    );
  }

  /**
   * Normalize the route to use the template path instead of actual values
   * This prevents high cardinality in metrics
   */
  private normalizeRoute(path: string): string {
    // If we have a route path from NestJS, use it (e.g., /api/transactions/:client)
    // Otherwise, use the URL and normalize common patterns
    return path
      .replace(/\/[0-9a-f-]{36}/g, '/:uuid') // Replace UUIDs
      .replace(/\/[0-9a-f]{24}/g, '/:objectId') // Replace MongoDB ObjectIds
      .replace(/\/\d+/g, '/:id'); // Replace numeric IDs
  }
}
