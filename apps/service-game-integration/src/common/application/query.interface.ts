import { ApiProperty } from '@nestjs/swagger';

export class PaginationQueryInput {
  @ApiProperty({
    description: 'Page number for pagination',
    required: false,
    default: 1,
    minimum: 1,
    type: Number,
  })
  page?: number;

  @ApiProperty({
    description: 'Number of items per page',
    required: false,
    default: 10,
    minimum: 1,
    maximum: 100,
    type: Number,
  })
  pageSize?: number;
}

export abstract class Query<TInput, TOutput> {
  //   protected _input: TInput;
  //
  //   @Inject(DIToken.DB_CONTEXT)
  //   protected _dbContext: IDbContext;
  //
  //   async execute(input: TInput): Promise<TOutput> {
  //     this._input = input;
  //
  //     return this.implementation();
  //   }
  //
  //   protected abstract implementation(): Promise<TOutput> | TOutput;
}
