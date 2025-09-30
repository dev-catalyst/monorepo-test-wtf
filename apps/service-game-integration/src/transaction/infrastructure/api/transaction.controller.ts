import { Body, Controller, Headers, Inject, Param, Post } from '@nestjs/common';
import { ApiParam, ApiResponse } from '@nestjs/swagger';

import { CommandToken } from '../../../common/di-tokens';
import {
  CreateTransactionCommandOutput,
  type ICreateTransactionCommand,
} from '../../application/commands/create-transaction.command';
import { GameClient } from '../../domain/enums/game-client.enum';

@Controller('transactions')
export class TransactionController {
  constructor(
    @Inject(CommandToken.CREATE_TRANSACTION)
    private readonly _createTransactionCommand: ICreateTransactionCommand,
  ) {}

  @Post(':client')
  @ApiParam({
    name: 'client',
    description: 'Game client name',
    type: String,
    example: GameClient.WTF,
    enum: GameClient,
  })
  @ApiResponse({
    status: 200,
    description: 'URL to access the initialized game',
    type: CreateTransactionCommandOutput,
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
