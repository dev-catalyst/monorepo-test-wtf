import { Module } from '@nestjs/common';

import { SecurityController } from './infrastructure/api/security.controller';

@Module({
  controllers: [SecurityController],
})
export class SecurityModule {}
