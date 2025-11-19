import { Body, Controller, Inject, Post } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';

import { CommandToken } from '../../../common/di-tokens';
import {
  GetBalanceCommandInput,
  GetBalanceCommandOutput,
  type IGetBalanceCommand,
} from '../../application/commands/get-balance.command';
import {
  type IPlaceBetCommand,
  PlaceBetCommandInput,
  PlaceBetCommandOutput,
} from '../../application/commands/place-bet.command';
import {
  type ISettleGameCommand,
  SettleGameCommandInput,
  SettleGameCommandOutput,
} from '../../application/commands/settle-game.command';
import {
  type IStartGameCommand,
  StartGameCommandInput,
  StartGameCommandOutput,
} from '../../application/commands/start-game.command';

@ApiTags('Game Round')
@Controller('game-rounds')
export class GameRoundController {
  constructor(
    @Inject(CommandToken.GAME_ROUND_PLACE_BET)
    private readonly _placeBetCommand: IPlaceBetCommand,
    @Inject(CommandToken.GAME_ROUND_START_GAME)
    private readonly _startGameCommand: IStartGameCommand,
    @Inject(CommandToken.GAME_ROUND_SETTLE_GAME)
    private readonly _settleGameCommand: ISettleGameCommand,
    @Inject(CommandToken.GAME_ROUND_GET_BALANCE)
    private readonly _getBalanceCommand: IGetBalanceCommand,
  ) {}

  @Post('start')
  @ApiResponse({
    status: 200,
    description: 'Game started successfully',
    type: StartGameCommandOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid start request',
  })
  async startGame(
    @Body() body: StartGameCommandInput,
  ): Promise<StartGameCommandOutput> {
    return this._startGameCommand.execute(body);
  }

  @Post('bet')
  @ApiResponse({
    status: 200,
    description: 'Bet placed successfully',
    type: PlaceBetCommandOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid bet request',
  })
  async placeBet(
    @Body() body: PlaceBetCommandInput,
  ): Promise<PlaceBetCommandOutput> {
    return this._placeBetCommand.execute(body);
  }

  @Post('settle')
  @ApiResponse({
    status: 200,
    description: 'Game settled successfully',
    type: SettleGameCommandOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid settle request',
  })
  async settleGame(
    @Body() body: SettleGameCommandInput,
  ): Promise<SettleGameCommandOutput> {
    return this._settleGameCommand.execute(body);
  }

  @Post('balance')
  @ApiResponse({
    status: 200,
    description: 'Balance retrieved successfully',
    type: GetBalanceCommandOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid balance request',
  })
  async getBalance(
    @Body() body: GetBalanceCommandInput,
  ): Promise<GetBalanceCommandOutput> {
    return this._getBalanceCommand.execute(body);
  }
}
