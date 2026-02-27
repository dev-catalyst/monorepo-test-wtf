import { createHash, createHmac } from 'node:crypto';

import {
  computeCombinedHash,
  createSeedPair,
  generateClientSeed,
  generateRandomNumber,
  generateRandomNumbers,
  generateServerSeed,
  generateVerifiableBatch,
  generateVerifiableResult,
  hashServerSeed,
  verifyRandomNumber,
  verifyRandomNumbers,
} from './provably-fair';

// Fixed seeds for deterministic test vectors
const SERVER_SEED =
  'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';
const CLIENT_SEED = 'test-client-seed-123';
const NONCE = 0;

// Pre-computed expected values for the fixed seeds above.
// Anyone can verify these independently using:
//   HMAC-SHA256(key=SERVER_SEED, message="test-client-seed-123:0")
//   then take first 8 hex chars, parse as uint32, divide by 2^32
const EXPECTED_HMAC_HEX = createHmac('sha256', SERVER_SEED)
  .update(`${CLIENT_SEED}:${NONCE}`)
  .digest('hex');
const EXPECTED_FIRST_8 = EXPECTED_HMAC_HEX.substring(0, 8);
const EXPECTED_NUMBER = Number.parseInt(EXPECTED_FIRST_8, 16) / 0x100000000;

describe('provably-fair', () => {
  describe('generateServerSeed', () => {
    it('should return a 64-character hex string (256 bits)', () => {
      const seed = generateServerSeed();
      expect(seed).toHaveLength(64);
      expect(seed).toMatch(/^[0-9a-f]{64}$/);
    });

    it('should generate unique seeds', () => {
      const seeds = new Set(Array.from({ length: 100 }, generateServerSeed));
      expect(seeds.size).toBe(100);
    });
  });

  describe('generateClientSeed', () => {
    it('should return a 32-character hex string (128 bits)', () => {
      const seed = generateClientSeed();
      expect(seed).toHaveLength(32);
      expect(seed).toMatch(/^[0-9a-f]{32}$/);
    });
  });

  describe('hashServerSeed', () => {
    it('should return SHA-256 hash of the server seed', () => {
      const hash = hashServerSeed(SERVER_SEED);
      const expected = createHash('sha256').update(SERVER_SEED).digest('hex');
      expect(hash).toBe(expected);
    });

    it('should return a 64-character hex string', () => {
      const hash = hashServerSeed(SERVER_SEED);
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('should be deterministic', () => {
      expect(hashServerSeed(SERVER_SEED)).toBe(hashServerSeed(SERVER_SEED));
    });
  });

  describe('generateRandomNumber', () => {
    it('should produce the expected value for known test vector', () => {
      const result = generateRandomNumber(SERVER_SEED, CLIENT_SEED, NONCE);
      expect(result).toBe(EXPECTED_NUMBER);
    });

    it('should return a number in [0, 1) range', () => {
      for (let nonce = 0; nonce < 1000; nonce++) {
        const result = generateRandomNumber(SERVER_SEED, CLIENT_SEED, nonce);
        expect(result).toBeGreaterThanOrEqual(0);
        expect(result).toBeLessThan(1);
      }
    });

    it('should be deterministic — same inputs always yield same output', () => {
      const a = generateRandomNumber(SERVER_SEED, CLIENT_SEED, 42);
      const b = generateRandomNumber(SERVER_SEED, CLIENT_SEED, 42);
      expect(a).toBe(b);
    });

    it('should produce different outputs for different nonces', () => {
      const a = generateRandomNumber(SERVER_SEED, CLIENT_SEED, 0);
      const b = generateRandomNumber(SERVER_SEED, CLIENT_SEED, 1);
      expect(a).not.toBe(b);
    });

    it('should produce different outputs for different server seeds', () => {
      const otherSeed =
        'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
      const a = generateRandomNumber(SERVER_SEED, CLIENT_SEED, 0);
      const b = generateRandomNumber(otherSeed, CLIENT_SEED, 0);
      expect(a).not.toBe(b);
    });

    it('should produce different outputs for different client seeds', () => {
      const a = generateRandomNumber(SERVER_SEED, 'seed-a', 0);
      const b = generateRandomNumber(SERVER_SEED, 'seed-b', 0);
      expect(a).not.toBe(b);
    });
  });

  describe('generateRandomNumbers', () => {
    it('should generate the requested count of numbers', () => {
      const results = generateRandomNumbers(SERVER_SEED, CLIENT_SEED, 0, 5);
      expect(results).toHaveLength(5);
    });

    it('should match individual calls with incremented nonces', () => {
      const batch = generateRandomNumbers(SERVER_SEED, CLIENT_SEED, 10, 3);
      expect(batch[0]).toBe(generateRandomNumber(SERVER_SEED, CLIENT_SEED, 10));
      expect(batch[1]).toBe(generateRandomNumber(SERVER_SEED, CLIENT_SEED, 11));
      expect(batch[2]).toBe(generateRandomNumber(SERVER_SEED, CLIENT_SEED, 12));
    });

    it('should return empty array for count=0', () => {
      const results = generateRandomNumbers(SERVER_SEED, CLIENT_SEED, 0, 0);
      expect(results).toHaveLength(0);
    });
  });

  describe('verifyRandomNumber', () => {
    it('should return true for a correct result', () => {
      const result = generateRandomNumber(SERVER_SEED, CLIENT_SEED, NONCE);
      expect(verifyRandomNumber(SERVER_SEED, CLIENT_SEED, NONCE, result)).toBe(
        true,
      );
    });

    it('should return false for an incorrect result', () => {
      expect(
        verifyRandomNumber(SERVER_SEED, CLIENT_SEED, NONCE, 0.999999),
      ).toBe(false);
    });

    it('should return false when server seed differs', () => {
      const result = generateRandomNumber(SERVER_SEED, CLIENT_SEED, NONCE);
      const tampered =
        'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
      expect(verifyRandomNumber(tampered, CLIENT_SEED, NONCE, result)).toBe(
        false,
      );
    });
  });

  describe('verifyRandomNumbers', () => {
    it('should return true for correct batch results', () => {
      const results = generateRandomNumbers(SERVER_SEED, CLIENT_SEED, 0, 5);
      expect(verifyRandomNumbers(SERVER_SEED, CLIENT_SEED, 0, results)).toBe(
        true,
      );
    });

    it('should return false if any single number is wrong', () => {
      const results = generateRandomNumbers(SERVER_SEED, CLIENT_SEED, 0, 5);
      results[2] = 0.123456; // tamper with one value
      expect(verifyRandomNumbers(SERVER_SEED, CLIENT_SEED, 0, results)).toBe(
        false,
      );
    });

    it('should return true for empty array', () => {
      expect(verifyRandomNumbers(SERVER_SEED, CLIENT_SEED, 0, [])).toBe(true);
    });
  });

  describe('computeCombinedHash', () => {
    it('should return SHA-256 of serverSeed:clientSeed:nonce', () => {
      const hash = computeCombinedHash(SERVER_SEED, CLIENT_SEED, NONCE);
      const expected = createHash('sha256')
        .update(`${SERVER_SEED}:${CLIENT_SEED}:${NONCE}`)
        .digest('hex');
      expect(hash).toBe(expected);
    });

    it('should be deterministic', () => {
      const a = computeCombinedHash(SERVER_SEED, CLIENT_SEED, 5);
      const b = computeCombinedHash(SERVER_SEED, CLIENT_SEED, 5);
      expect(a).toBe(b);
    });
  });

  describe('generateVerifiableResult', () => {
    it('should include result, seed info, and combined hash', () => {
      const vr = generateVerifiableResult(SERVER_SEED, CLIENT_SEED, NONCE);

      expect(vr.result).toBe(EXPECTED_NUMBER);
      expect(vr.seed.serverSeed).toBe(SERVER_SEED);
      expect(vr.seed.serverSeedHash).toBe(hashServerSeed(SERVER_SEED));
      expect(vr.seed.clientSeed).toBe(CLIENT_SEED);
      expect(vr.seed.nonce).toBe(NONCE);
      expect(vr.combinedHash).toBe(
        computeCombinedHash(SERVER_SEED, CLIENT_SEED, NONCE),
      );
    });

    it('result should be independently verifiable', () => {
      const vr = generateVerifiableResult(SERVER_SEED, CLIENT_SEED, NONCE);
      expect(
        verifyRandomNumber(
          vr.seed.serverSeed,
          vr.seed.clientSeed,
          vr.seed.nonce,
          vr.result,
        ),
      ).toBe(true);
    });
  });

  describe('generateVerifiableBatch', () => {
    it('should include results, seed info, and combined hash', () => {
      const batch = generateVerifiableBatch(SERVER_SEED, CLIENT_SEED, 0, 3);

      expect(batch.results).toHaveLength(3);
      expect(batch.seed.serverSeed).toBe(SERVER_SEED);
      expect(batch.seed.nonce).toBe(0);
      expect(batch.combinedHash).toBe(
        computeCombinedHash(SERVER_SEED, CLIENT_SEED, 0),
      );
    });

    it('results should be independently verifiable', () => {
      const batch = generateVerifiableBatch(SERVER_SEED, CLIENT_SEED, 5, 4);
      expect(
        verifyRandomNumbers(
          batch.seed.serverSeed,
          batch.seed.clientSeed,
          batch.seed.nonce,
          batch.results,
        ),
      ).toBe(true);
    });
  });

  describe('createSeedPair', () => {
    it('should generate server seed, hash, and client seed', () => {
      const pair = createSeedPair();

      expect(pair.serverSeed).toHaveLength(64);
      expect(pair.serverSeed).toMatch(/^[0-9a-f]{64}$/);
      expect(pair.serverSeedHash).toBe(hashServerSeed(pair.serverSeed));
      expect(pair.clientSeed).toHaveLength(32);
      expect(pair.clientSeed).toMatch(/^[0-9a-f]{32}$/);
    });

    it('should use provided client seed when given', () => {
      const pair = createSeedPair('my-custom-seed');
      expect(pair.clientSeed).toBe('my-custom-seed');
    });

    it('should generate unique pairs', () => {
      const a = createSeedPair();
      const b = createSeedPair();
      expect(a.serverSeed).not.toBe(b.serverSeed);
    });
  });

  describe('distribution sanity check', () => {
    it('should produce roughly uniform distribution over many samples', () => {
      const buckets = new Array(10).fill(0);
      const sampleCount = 10000;

      for (let i = 0; i < sampleCount; i++) {
        const value = generateRandomNumber(SERVER_SEED, CLIENT_SEED, i);
        const bucket = Math.min(Math.floor(value * 10), 9);
        buckets[bucket]++;
      }

      const expected = sampleCount / 10;
      for (const count of buckets) {
        // Each bucket should be within 5% of expected
        expect(count).toBeGreaterThan(expected * 0.85);
        expect(count).toBeLessThan(expected * 1.15);
      }
    });
  });
});
