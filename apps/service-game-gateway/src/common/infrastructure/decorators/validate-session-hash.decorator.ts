import { UseInterceptors, applyDecorators } from '@nestjs/common';

import { SessionHashInterceptor } from '../interceptors/session-hash.interceptor';

export function ValidateSessionHash() {
  return applyDecorators(UseInterceptors(SessionHashInterceptor));
}
