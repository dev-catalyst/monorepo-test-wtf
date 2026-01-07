import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsString } from 'class-validator';

import { Command } from '../../../common/application/command.interface';

export class UpdateJackpotPoolCommandInput {
  @ApiProperty({
    description: 'Jackpot ID',
    required: true,
    type: String,
  })
  @IsString({ message: 'Jackpot ID must be a valid string' })
  merchantId: string;

  @IsString({ message: 'Jackpot ID must be a valid string' })
  gameId: string;
}

export class UpdateJackpotPoolCommandOutput {
  @ApiProperty({
    description: 'Jackpot pool ID',
    type: String,
  })
  id: string;

  // @ApiProperty({
  //   description: 'Updated jackpot amount',
  //   type: Number,
  // })
  // amount: number;
  //
  // @ApiProperty({
  //   description: 'Pool status',
  //   type: String,
  // })
  // status: string;
}

export interface IUpdateJackpotPoolCommand {
  execute(
    args: UpdateJackpotPoolCommandInput,
  ): Promise<UpdateJackpotPoolCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class UpdateJackpotPoolCommand
  extends Command<UpdateJackpotPoolCommandInput, UpdateJackpotPoolCommandOutput>
  implements IUpdateJackpotPoolCommand
{
  protected async implementation(): Promise<UpdateJackpotPoolCommandOutput> {
    const { merchantId, gameId } = this._input;

    const existingJackpot =
      await this._dbContext.jackpotPoolRepository.findByMerchantAndGame(
        merchantId,
        gameId,
      );

    if (!existingJackpot) {
      throw new Error(`Jackpot with ID ${existingJackpot.jackpotPoolId} not found`);
    }

    // // const updatedJackpot = await this._dbContext.jackpotRepository.update(
    //   jackpotId,
    //   {
    //     amount: amountToAdd
    //       ? existingJackpot.amount + amountToAdd
    //       : existingJackpot.amount,
    //     status: status || existingJackpot.status,
    //     lastUpdated: new Date(),
    //   },
    // );
    //
    // return {
    //   id: updatedJackpot.id,
    //   amount: updatedJackpot.amount,
    //   status: updatedJackpot.status,
    //   updatedAt: updatedJackpot.lastUpdated,
    // };

    return {
      id: 'jackpotPoolId',
      // amount: existingJackpot.amount,
      // status: existingJackpot.status,
      // updatedAt: existingJackpot.lastUpdated,
    };
  }
}
