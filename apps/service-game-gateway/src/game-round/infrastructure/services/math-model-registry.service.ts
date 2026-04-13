import { Inject, Injectable } from '@nestjs/common';

import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';

import { ServiceToken } from '../../../common/di-tokens';
import type {
  GameResult,
  IMathModel,
  IMathModelService,
} from '../../application/boundaries/math-model.interface';

@Injectable()
export class MathModelRegistryService implements IMathModelService {
  private readonly _models = new Map<string, IMathModel>();

  constructor(
    @Inject(ServiceToken.MATH_MODELS)
    models: IMathModel[],
  ) {
    for (const model of models) {
      const eventType = model.getEventType();

      if (this._models.has(eventType)) {
        throw new Error(
          `Duplicate math model registration for event type '${eventType}'. ` +
            'Each event type must map to exactly one math model.',
        );
      }

      this._models.set(eventType, model);
    }
  }

  getRandomNumberCount(eventType: string): number {
    return this.resolveModel(eventType).randomNumberCount;
  }

  computeResult(
    eventType: string,
    randomNumbers: number[],
    data?: Record<string, unknown>,
  ): GameResult {
    return this.resolveModel(eventType).play(randomNumbers, data);
  }

  isMultiStep(eventType: string): boolean {
    return this.resolveModel(eventType).isMultiStep;
  }

  getMultipliers(eventType: string): Record<string, number[]> | null {
    const model = this._models.get(eventType);
    if (!model) {
      return null;
    }
    return model.getMultipliersByRiskLevel();
  }

  private resolveModel(eventType: string): IMathModel {
    const model = this._models.get(eventType);

    if (!model) {
      const supported = Array.from(this._models.keys()).join(', ');
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_PARAMETER_VALUE,
        'Unsupported event type',
        `Event type '${eventType}' is not supported. Supported types: ${supported}`,
      );
    }

    return model;
  }
}
