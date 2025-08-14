import { Logger } from '@nestjs/common';
import { isObject } from '@nestjs/common/utils/shared.utils';

import { SecurityService } from '../services';
import { Utilities } from './utilities';

interface HttpMethodAndPath {
  method: string;
  path: string;
}

interface HttpRequestInfo {
  query?: unknown;
  params: unknown;
  body: unknown;
}

interface HttpResponseInfo {
  status: number;
  statusText: string;
  data: unknown;
}

interface LoggingHelperConfig {
  /** Logger instance. Required */
  logger: Logger;
  /** Security service instance. Optional. To encrypt sensitive content that you want to be reversible. */
  securityService?: SecurityService;
}

/**
 * Help logging such that messages are consistent and sensitive information in the payload is encrypted.
 * Also, long log messages are truncated and uploaded to S3.
 * There are many try catch with ignore comments because we don't want to fail the application just because of logging.
 */
export class LoggingHelper {
  private readonly logger: Logger;
  private readonly securityService?: SecurityService;

  /**
   * Log content will be truncated to this length
   * @private
   */
  private readonly truncateLength = 2000;

  private readonly protectedObjectKeys = [
    'password',
    'accessToken',
    'refreshToken',
  ];

  constructor(config: LoggingHelperConfig) {
    this.logger = config.logger;
    if (config.securityService) {
      this.securityService = config.securityService;
    }
  }

  public logHttpRequestIngress(
    urlMethod: HttpMethodAndPath,
    requestInfo: HttpRequestInfo,
  ): void {
    this.debugLog(
      `HTTP Req (in): ${urlMethod.method} ${urlMethod.path}`,
      requestInfo,
    );
  }

  public logHttpRequestEgress(
    urlMethod: HttpMethodAndPath,
    requestInfo: HttpRequestInfo,
  ): void {
    this.debugLog(
      `HTTP Req (out): ${urlMethod.method} ${urlMethod.path}`,
      requestInfo,
    );
  }

  public logHttpResponse(
    urlMethod: HttpMethodAndPath,
    httpResponseInfo: HttpResponseInfo,
  ): void {
    this.debugLog(
      `HTTP Res (in): ${urlMethod.method} ${urlMethod.path}`,
      httpResponseInfo,
    );
  }

  public logKafkaIngress(topicName: string, payload: unknown): void {
    this.debugLog(`Kafka (in): ${topicName}`, payload);
  }

  public logKafkaEgress(topicName: string, payload: unknown): void {
    this.debugLog(`Kafka Emit (out): ${topicName}`, payload);
  }

  private debugLog(message: string, context?: unknown): void {
    if (context) {
      context = this.filterContext(context);
    }

    this.logger.debug(`${message}; ${context}`);
  }

  private filterContext(context: string | object): unknown {
    let finalContext: string | object;
    if (typeof context === 'string') {
      return context;
    }

    finalContext = context;
    if (isObject(context)) {
      const contextStr = JSON.stringify(context, this.getValueSanitizer());
      finalContext = JSON.parse(contextStr);
    }

    if (finalContext && isObject(finalContext)) {
      finalContext = this.filterSensitiveData(finalContext);
    }

    if (isObject(finalContext)) {
      try {
        finalContext = JSON.stringify(finalContext);
        // Truncate if too long
        if (finalContext.length > this.truncateLength) {
          return this.truncateContent(finalContext);
        }
      } catch (e) {
        this.logger.warn(`Error stringify context`, e);
      }
    }

    return finalContext;
  }

  private getValueSanitizer() {
    // This is to avoid circular reference
    const seen = new WeakSet();
    return (key: string, value: unknown): unknown => {
      if (typeof value === 'object' && value !== null) {
        // Circular reference found, discard value
        if (seen.has(value)) {
          return;
        }
        seen.add(value);
      }

      // Exclude values whose key starts with underscore
      if (key?.startsWith('_')) {
        return;
      }

      return value;
    };
  }

  private filterSensitiveData(context: object): string | object {
    if (!this.securityService) {
      this.logger.warn(
        'SecurityService is not initialized, skipping encryption',
      );
      return context;
    }

    try {
      context = Utilities.transformObjectValues(
        context,
        this.protectedObjectKeys,
        (value) => `encrypted[${this.securityService?.encrypt(value)}]`,
      );
    } catch (e) {
      this.logger.error('Error encrypting sensitive data', e);
    }

    return context;
  }

  private truncateContent(content: string): string {
    const ellipsis = '...';
    const finalContextLength = content.length;
    const firstHalfContent = content.substring(
      0,
      Math.floor(this.truncateLength / 2),
    );
    const secondHalfContent = content.substring(
      finalContextLength - Math.ceil(this.truncateLength / 2),
    );

    return `${firstHalfContent}${ellipsis}${secondHalfContent}`;
  }
}
