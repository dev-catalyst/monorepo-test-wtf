export const NEW_USER_THRESHOLD = 20;
export const LOW_BET_MIN = 1;
export const LOW_BET_MAX = 20;
export const MEDIUM_BET_MIN = 20;
export const MEDIUM_BET_MAX = 50;

// Max tolerable strike rates
export const NEW_USER_RATES = {
  first: 0.1,
  second: 0.16,
  third: 0.25,
};

export const LOW_BET_RATES = {
  first: 0.06,
  second: 0.1,
  third: 0.14,
};

export const MEDIUM_BET_RATES = {
  first: 0.075,
  second: 0.13,
  third: 0.17,
};

export const HIGH_BET_RATES = {
  first: 0.065,
  second: 0.11,
  third: 0.15,
};

// RNG-based difficulty calculation for Base RTP of 82% with 10% jackpot. Final RTP = 92% approx.
export const WTC_RNG_PROFILES = [
  { name: 'RANK1', payout: 3.0, probability: 0.095, hasJackpot: true },
  { name: 'RANK2', payout: 2.0, probability: 0.12, hasJackpot: false },
  { name: 'RANK3', payout: 1.5, probability: 0.2, hasJackpot: false },
];
