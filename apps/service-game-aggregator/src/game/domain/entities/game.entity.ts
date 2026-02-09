import { Currency } from '@wtfstudios/common';

export class Game {
  private readonly _gameId!: string;
  private readonly _name: string;
  private readonly _image: string;
  private readonly _type: string;
  private readonly _currencies: Currency[];

  constructor({
    gameId,
    name,
    image,
    type,
    currencies,
  }: {
    gameId?: string;
    name: string;
    image: string;
    type: string;
    currencies?: Currency[];
  }) {
    if (gameId) {
      this._gameId = gameId;
    }
    this._name = name;
    this._image = image;
    this._type = type;
    this._currencies = currencies || [];
  }

  get gameId(): string {
    return this._gameId;
  }

  get name(): string {
    return this._name;
  }

  get image(): string {
    return this._image;
  }

  get type(): string {
    return this._type;
  }

  get currencies(): Currency[] {
    return this._currencies;
  }
}
