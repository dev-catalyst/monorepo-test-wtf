export class GetMerchantByIdQueryInput {
  merchantId: string;
}

export class GetMerchantByIdQueryOutput {
  id: string;
  name: string;
  merchantKey: string;
  merchantUrl: string;
}
