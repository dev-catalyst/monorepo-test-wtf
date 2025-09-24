import { Controller, Get } from '@nestjs/common';

@Controller('transactions')
export class TransactionController {
  @Get()
  async listTransactions() {
    return { message: 'Transactions' };
  }
}
