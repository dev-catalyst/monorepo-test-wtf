import { ApiKey } from '../../../domain/entities/api-key.entity';

export class ValidateApiKeyQueryInput {
  key: string;
}

export class ValidateApiKeyQueryOutput extends ApiKey {}
