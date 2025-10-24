// RNG-based difficulty calculation for Base RTP of 82% with 10% jackpot. Final RTP = 92% approx.
export const STG_RNG_PROFILES = [
  { name: 'TIER1', payout: 3.0, probability: 0.095, hasJackpot: true },
  { name: 'TIER2', payout: 2.0, probability: 0.12, hasJackpot: false },
  { name: 'TIER3', payout: 1.5, probability: 0.2, hasJackpot: false },
];
