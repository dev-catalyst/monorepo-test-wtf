import { Injectable } from '@nestjs/common';

import { IGameClientAdapter } from '../../../application/boundaries/game-client-adapter.interface';
import { IGameClientFactory } from '../../../application/boundaries/game-client-factory.interface';
import { GameClient } from '../../../domain/enums/game-client.enum';
import { WtfGameClientAdapter } from './wtf-game-client.adapter';

@Injectable()
export class GameClientFactory implements IGameClientFactory {
  constructor(private readonly _wtfGameClientAdapter: WtfGameClientAdapter) {}

  getAdapter(gameClientName: GameClient): IGameClientAdapter {
    switch (gameClientName.toUpperCase()) {
      case GameClient.WTF:
        return this._wtfGameClientAdapter;
      default:
        throw new Error(`Unknown game client: ${gameClientName}`);
    }
  }
}
