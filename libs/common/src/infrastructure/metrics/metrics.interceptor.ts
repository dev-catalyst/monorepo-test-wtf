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

    // Get the route path, falling back to URL without query parameters
    const routePath = this.getRoutePath(request);

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = (Date.now() - startTime) / 1000; // Convert to seconds
          this.metricsService.recordHttpRequest(
            request.method,
            this.normalizeRoute(routePath),
            response.statusCode,
            duration,
          );
        },
        error: () => {
          const duration = (Date.now() - startTime) / 1000; // Convert to seconds
          this.metricsService.recordHttpRequest(
            request.method,
            this.normalizeRoute(routePath),
            response.statusCode || 500,
            duration,
          );
        },
      }),
    );
  }

  /**
   * Get the route path, preferring request.route.path and stripping query parameters
   * from request.url as a fallback
   */
  private getRoutePath(request: any): string {
    // Prefer the route path from NestJS if available
    if (request.route?.path) {
      return request.route.path;
    }

    // Fallback to request.url, but strip query parameters to prevent high cardinality
    const url = request.url || '/';
    return url.split('?')[0];
  }

  /**
   * Normalize the route to use the template path instead of actual values
   * This prevents high cardinality in metrics
   */
  private normalizeRoute(path: string): string {
    // If we have a route path from NestJS, use it (e.g., /api/transactions/:client)
    // Otherwise, use the URL and normalize common patterns
    return path
      .replace(
        /\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g,
        '/:uuid',
      ) // Replace UUIDs
      .replace(/\/[0-9a-f]{24}/g, '/:objectId') // Replace MongoDB ObjectIds
      .replace(/\/\d+/g, '/:id'); // Replace numeric IDs
  }
}
