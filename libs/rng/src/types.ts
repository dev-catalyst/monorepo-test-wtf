export interface GameSeedInfo {
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
}

export interface VerifiableResult {
  /** Random number in [0, 1) range */
  result: number;
  /** Seed data used to produce this result */
  seed: GameSeedInfo;
  /** SHA-256 hash of serverSeed:clientSeed:nonce — acts as a unique fingerprint for this result */
  combinedHash: string;
}

export interface BatchVerifiableResult {
  /** Random numbers in [0, 1) range */
  results: number[];
  /** Seed data used to produce these results (nonce = starting nonce) */
  seed: GameSeedInfo;
  /** SHA-256 hash of serverSeed:clientSeed:nonce */
  combinedHash: string;
}
