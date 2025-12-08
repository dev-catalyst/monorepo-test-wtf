import { IGameClientAdapter } from './game-client-adapter.interface';

export interface IGameClientFactory {
  getAdapter(provider: string): IGameClientAdapter;
}
