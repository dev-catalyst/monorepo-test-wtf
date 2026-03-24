import {
  Body,
  Controller,
  Headers,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiParam, ApiResponse } from '@nestjs/swagger';

import { AuditAction, ResourceType } from '@wtfstudios/common';

import { Audit } from '../../../audit/infrastructure/decorators/audit.decorator';
import { CommandToken } from '../../../common/di-tokens';
import { ShutdownGuard } from '../../../common/infrastructure/guards/shutdown.guard';
import {
  CreateTransactionCommandOutput,
  type ICreateTransactionCommand,
} from '../../application/commands/create-transaction.command';
import { GameClient } from '../../domain/enums/game-client.enum';

@Controller('transactions')
@UseGuards(ShutdownGuard)
export class TransactionController {
  constructor(
    @Inject(CommandToken.CREATE_TRANSACTION)
    private readonly _createTransactionCommand: ICreateTransactionCommand,
  ) {}

  @Post(':client')
  @Audit({
    action: AuditAction.TRANSACTION_CREATED,
    resourceType: ResourceType.TRANSACTION,
  })
  @ApiParam({
    name: 'client',
    description: 'Game client name',
    type: String,
    example: GameClient.WTF,
    enum: GameClient,
  })
  @ApiResponse({
    status: 200,
    description:
      'Transaction processed successfully. Returns transaction details and updated balance',
    type: CreateTransactionCommandOutput,
  })
  @ApiResponse({
    status: 503,
    description: 'Service unavailable during emergency shutdown (BET blocked)',
  })
  async createTransactions(
    @Headers() headers: Record<string, string>,
    @Param('client') gameClientName: GameClient,
    @Body()
    request: {
      [key: string]: unknown;
    },
  ): Promise<CreateTransactionCommandOutput> {
    return this._createTransactionCommand.execute({
      headers,
      gameClientName,
      request,
    });
  }
}
