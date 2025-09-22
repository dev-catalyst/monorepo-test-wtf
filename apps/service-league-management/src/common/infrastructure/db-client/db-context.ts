import { Injectable, Logger } from '@nestjs/common';

import { IDbContext } from '../../application/db-context.interface';

@Injectable()
export class DbContext implements IDbContext {
  private readonly _logger = new Logger(DbContext.name);

  async startTransaction(): Promise<void> {
    this._logger.warn(`startTransaction;`);
    // Implement transaction start logic here
  }

  async commitTransaction(): Promise<void> {
    this._logger.warn(`commitTransaction;`);
    // Implement transaction commit logic here
  }

  async rollbackTransaction(): Promise<void> {
    this._logger.warn(`rollbackTransaction;`);
    // Implement transaction rollback logic here
  }
}
