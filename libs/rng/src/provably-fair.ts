import { createHash, createHmac, randomBytes } from 'node:crypto';

import type { BatchVerifiableResult, VerifiableResult } from './types.js';

/**
 * Generate a cryptographically secure server seed (256-bit).
 * Returns a 64-character hex string.
 */
export function generateServerSeed(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Generate a default client seed (128-bit).
 * Returns a 32-character hex string.
 */
export function generateClientSeed(): string {
  return randomBytes(16).toString('hex');
}

/**
 * Compute the SHA-256 hash of a server seed.
 * This hash is shared with the player before the game starts
 * as a pre-commitment, proving the server cannot change the seed after the fact.
 */
export function hashServerSeed(serverSeed: string): string {
  return createHash('sha256').update(serverSeed).digest('hex');
}

/**
 * Generate a provably fair random number in [0, 1) range.
 *
 * Algorithm:
 * 1. Compute HMAC-SHA256 with serverSeed as key and "clientSeed:nonce" as message
 * 2. Take the first 4 bytes (8 hex chars) of the resulting hash
 * 3. Interpret as a 32-bit unsigned integer
 * 4. Divide by 2^32 to normalize to [0, 1) range
 *
 * This is deterministic: the same inputs always produce the same output,
 * enabling independent verification by any party.
 */
export function generateRandomNumber(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
): number {
  const hmac = createHmac('sha256', serverSeed);
  hmac.update(`${clientSeed}:${nonce}`);
  const hash = hmac.digest('hex');

  const hex = hash.substring(0, 8);
  const decimal = Number.parseInt(hex, 16);

  return decimal / 0x100000000; // 2^32
}

/**
 * Generate multiple provably fair random numbers in a single batch.
 * Each number uses an incremented nonce: startNonce, startNonce+1, ...
 */
export function generateRandomNumbers(
  serverSeed: string,
  clientSeed: string,
  startNonce: number,
  count: number,
): number[] {
  const numbers: number[] = [];
  for (let i = 0; i < count; i++) {
    numbers.push(generateRandomNumber(serverSeed, clientSeed, startNonce + i));
  }
  return numbers;
}

/**
 * Verify that a claimed random number matches the expected output
 * for the given seed parameters.
 */
export function verifyRandomNumber(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  claimedResult: number,
): boolean {
  const actual = generateRandomNumber(serverSeed, clientSeed, nonce);
  return Math.abs(actual - claimedResult) < Number.EPSILON * 1000;
}

/**
 * Verify that a batch of claimed random numbers matches the expected outputs.
 */
export function verifyRandomNumbers(
  serverSeed: string,
  clientSeed: string,
  startNonce: number,
  claimedResults: number[],
): boolean {
  for (let i = 0; i < claimedResults.length; i++) {
    if (
      !verifyRandomNumber(
        serverSeed,
        clientSeed,
        startNonce + i,
        claimedResults[i],
      )
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Compute a combined hash that acts as a unique fingerprint for a specific
 * seed+nonce combination. Used for audit trails and result identification.
 */
export function computeCombinedHash(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
): string {
  return createHash('sha256')
    .update(`${serverSeed}:${clientSeed}:${nonce}`)
    .digest('hex');
}

/**
 * Generate a single verifiable result with full seed info and combined hash.
 * Suitable for recording alongside a game round.
 */
export function generateVerifiableResult(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
): VerifiableResult {
  return {
    result: generateRandomNumber(serverSeed, clientSeed, nonce),
    seed: {
      serverSeed,
      serverSeedHash: hashServerSeed(serverSeed),
      clientSeed,
      nonce,
    },
    combinedHash: computeCombinedHash(serverSeed, clientSeed, nonce),
  };
}

/**
 * Generate a batch of verifiable results with full seed info and combined hash.
 * Suitable for games that need multiple random numbers per round.
 */
export function generateVerifiableBatch(
  serverSeed: string,
  clientSeed: string,
  startNonce: number,
  count: number,
): BatchVerifiableResult {
  return {
    results: generateRandomNumbers(serverSeed, clientSeed, startNonce, count),
    seed: {
      serverSeed,
      serverSeedHash: hashServerSeed(serverSeed),
      clientSeed,
      nonce: startNonce,
    },
    combinedHash: computeCombinedHash(serverSeed, clientSeed, startNonce),
  };
}

/**
 * Create a new seed pair: server seed + its hash, and optionally a client seed.
 * Returns the seeds and the pre-commitment hash to share with the player.
 */
export function createSeedPair(clientSeed?: string): {
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
} {
  const serverSeed = generateServerSeed();
  return {
    serverSeed,
    serverSeedHash: hashServerSeed(serverSeed),
    clientSeed: clientSeed ?? generateClientSeed(),
  };
}
