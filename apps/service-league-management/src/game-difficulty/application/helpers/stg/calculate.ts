import { stgDifficultyParams } from './difficultyParams'
import { STGDifficulty } from './types'

export function calculateSTGDifficulty(winStreak: number): STGDifficulty {
  if (winStreak >= 4) return STGDifficulty.NIGHTMARE
  if (winStreak === 3) return STGDifficulty.BRUTAL
  if (winStreak === 2) return STGDifficulty.HARD
  if (winStreak === 1) return STGDifficulty.NORMAL
  return STGDifficulty.EASY
}

export function getSTGDifficultyParams(winStreak: number) {
  const level = calculateSTGDifficulty(winStreak)
  return stgDifficultyParams[level]
}
