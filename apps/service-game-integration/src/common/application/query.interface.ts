import { Inject } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsNumber, IsOptional, Max, Min } from 'class-validator';

import { DIToken } from '../di-tokens';
import { type IDbContext } from './db-context.interface';

export class PaginationQueryInput {
  @ApiProperty({
    description: 'Page number for pagination',
    required: false,
    default: 1,
    minimum: 1,
    type: Number,
  })
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  @IsOptional()
  page?: number;

  @ApiProperty({
    description: 'Number of items per page',
    required: false,
    default: 10,
    minimum: 1,
    maximum: 100,
    type: Number,
  })
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  @Max(100)
  @IsOptional()
  pageSize?: number;
}

export class PaginationQueryOutput<T> {
  @ApiProperty({
    description: 'List of items',
    type: [Object],
    isArray: true,
  })
  items: T[];

  @ApiProperty({
    description: 'Total number of items',
    type: Number,
  })
  total: number;

  @ApiProperty({
    description: 'Page number for pagination',
    type: Number,
  })
  page: number;

  @ApiProperty({
    description: 'Number of items per page',
    type: Number,
  })
  pageSize: number;
}

export abstract class Query<TInput, TOutput> {
  protected _input: TInput;

  @Inject(DIToken.DB_CONTEXT)
  protected _dbContext: IDbContext;

  async execute(input: TInput): Promise<TOutput> {
    this._input = input;

    return this.implementation();
  }

  protected abstract implementation(): Promise<TOutput> | TOutput;
}
