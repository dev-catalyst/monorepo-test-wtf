import { DifficultyParams, GameDifficulty } from './types'

export const difficultyParams: Record<GameDifficulty, DifficultyParams> = {
  [GameDifficulty.EASY]: {
    // Easy (Hook the player)
    catchUpFactor: 0.03,
    maxCatchUpBonus: 0.5,
    variationFactor: 0.8,
    botMinSpeed: 1,
    botMaxSpeed: 6,
  },
  [GameDifficulty.NORMAL]: {
    // Normal (Balanced gameplay)
    catchUpFactor: 0.05,
    maxCatchUpBonus: 1.5,
    variationFactor: 0.8,
    botMinSpeed: 1.2,
    botMaxSpeed: 6.0,
  },
  [GameDifficulty.HARD]: {
    // Impossible to win 1st place
    catchUpFactor: 0.06,
    maxCatchUpBonus: 1.8,
    variationFactor: 0.8,
    botMinSpeed: 1.4,
    botMaxSpeed: 7.0,
    guaranteedPosition: '2nd-or-worse',
  },
  [GameDifficulty.BRUTAL]: {
    // Impossible to place top 2
    catchUpFactor: 0.06,
    maxCatchUpBonus: 1.8,
    variationFactor: 0.8,
    botMinSpeed: 1.4,
    botMaxSpeed: 7.0,
    guaranteedPosition: '3rd-or-worse',
  },
  [GameDifficulty.NIGHTMARE]: {
    // Impossible to place top 3 (guaranteed last place)
    catchUpFactor: 0.06,
    maxCatchUpBonus: 1.8,
    variationFactor: 0.8,
    botMinSpeed: 1.4,
    botMaxSpeed: 7.0,
    guaranteedPosition: 'lose',
  },
}

export function getChosenBots(
  guaranteedPosition?: '2nd-or-worse' | '3rd-or-worse' | 'lose',
  totalBots = 7
): number[] {
  let botsToChoose = 0
  switch (guaranteedPosition) {
    case '2nd-or-worse':
      botsToChoose = 1
      break
    case '3rd-or-worse':
      botsToChoose = 2
      break
    case 'lose':
      botsToChoose = 3
      break
  }

  const allBots = Array.from({ length: totalBots }, (_, i) => i)
  const selectedBots: number[] = []

  for (let i = 0; i < botsToChoose; i++) {
    const randomIndex = Math.floor(Math.random() * allBots.length)
    selectedBots.push(allBots[randomIndex])
    allBots.splice(randomIndex, 1) // Remove to ensure uniqueness
  }

  return selectedBots
}
