export class Merchant {
  private readonly _id: string;
  private readonly _name: string;
  private readonly _merchantKey: string;
  private readonly _merchantUrl: string;

  constructor(
    id: string,
    name: string,
    merchantKey: string,
    merchantUrl: string,
  ) {
    this._id = id;
    this._name = name;
    this._merchantKey = merchantKey;
    this._merchantUrl = merchantUrl;
  }

  get id(): string {
    return this._id;
  }

  get name(): string {
    return this._name;
  }

  get merchantKey(): string {
    return this._merchantKey;
  }

  get merchantUrl(): string {
    return this._merchantUrl;
  }
}
