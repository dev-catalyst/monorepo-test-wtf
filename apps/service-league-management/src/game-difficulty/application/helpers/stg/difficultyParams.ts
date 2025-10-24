import { STGDifficulty, STGDifficultyParams } from './types'

export const stgDifficultyParams: Record<STGDifficulty, STGDifficultyParams> = {
  [STGDifficulty.EASY]: {
    shakeIntensity: 0,
    level: STGDifficulty.EASY,
  },
  [STGDifficulty.NORMAL]: {
    shakeIntensity: 0.1,
    level: STGDifficulty.NORMAL,
  },
  [STGDifficulty.HARD]: {
    shakeIntensity: 0.2,
    level: STGDifficulty.HARD,
  },
  [STGDifficulty.BRUTAL]: {
    shakeIntensity: 0.3,
    level: STGDifficulty.BRUTAL,
  },
  [STGDifficulty.NIGHTMARE]: {
    shakeIntensity: 0.4,
    level: STGDifficulty.NIGHTMARE,
  },
}
