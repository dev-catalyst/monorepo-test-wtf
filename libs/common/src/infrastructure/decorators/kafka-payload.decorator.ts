import { ValidationPipe } from '@nestjs/common';
import { Payload } from '@nestjs/microservices';

/**
 * This is an alias for @Payload('value', new ValidationPipe())
 * @constructor
 */
export function MessageQueuePayload(): ParameterDecorator {
  return Payload(
    new ValidationPipe({
      // forbidUnknownValues: false,
    }),
  );
}
