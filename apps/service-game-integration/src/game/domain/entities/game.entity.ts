export class Game {
  private readonly _id: string;
  private readonly _name: string;
  private readonly _image: string;
  private readonly _type: string;
  private readonly _currencies: string[];

  constructor(
    id: string,
    name?: string,
    image?: string,
    type?: string,
    currencies?: string[],
  ) {
    this._id = id;
    this._name = name;
    this._image = image;
    this._type = type;
    this._currencies = currencies || [];
  }

  get id(): string {
    return this._id;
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

  get currencies(): string[] {
    return this._currencies;
  }
}
