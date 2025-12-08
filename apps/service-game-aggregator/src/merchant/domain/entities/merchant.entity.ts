export class Merchant {
  private readonly _merchantId: string;
  private readonly _name: string;
  private readonly _secretKey: string;
  private readonly _webhookUrl: string;

  constructor({
    merchantId,
    name,
    secretKey,
    webhookUrl,
  }: {
    merchantId: string;
    name: string;
    secretKey: string;
    webhookUrl: string;
  }) {
    this._merchantId = merchantId;
    this._name = name;
    this._secretKey = secretKey;
    this._webhookUrl = webhookUrl;
  }

  get merchantId(): string {
    return this._merchantId;
  }

  get name(): string {
    return this._name;
  }

  get secretKey(): string {
    return this._secretKey;
  }

  get webhookUrl(): string {
    return this._webhookUrl;
  }
}
