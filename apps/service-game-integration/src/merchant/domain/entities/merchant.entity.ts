export class Merchant {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly merchantKey: string,
    public readonly merchantUrl: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}
