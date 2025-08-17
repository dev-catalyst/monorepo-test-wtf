export interface PaginationQueryInput {
  page?: number;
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
