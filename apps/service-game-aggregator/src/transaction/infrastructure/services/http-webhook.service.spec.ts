import { Logger } from '@nestjs/common';

import axios, { AxiosResponse } from 'axios';
import crypto from 'crypto';

import { Utilities } from '../../../common/infrastructure/helpers/utilities';
import { Merchant } from '../../../merchant/domain/entities/merchant.entity';
import { HttpWebhookService } from './http-webhook.service';

jest.mock('axios');
jest.mock('../../../common/infrastructure/helpers/utilities');
jest.mock('crypto');

const mockedAxios = axios as jest.Mocked<typeof axios>;
const mockedUtilities = Utilities as jest.Mocked<typeof Utilities>;
const mockedCrypto = crypto as jest.Mocked<typeof crypto>;

describe('HttpWebhookService', () => {
  let service: HttpWebhookService;
  let merchant: Merchant;
  let loggerWarnSpy: jest.SpyInstance;

  beforeEach(() => {
    service = new HttpWebhookService();
    merchant = new Merchant({
      merchantId: 'test-merchant-id',
      name: 'Test Merchant',
      secretKey: 'test-secret-key',
      webhookUrl: 'https://example.com/webhook',
    });

    loggerWarnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();

    jest.clearAllMocks();
  });

  describe('call', () => {
    const mockPayload = { amount: 100, currency: 'USD' };

    beforeEach(() => {
      mockedCrypto.randomBytes.mockReturnValue(
        // @ts-expect-error ArrayBuffer
        Buffer.from('mockedbytes123456'),
      );
      jest.spyOn(Date, 'now').mockReturnValue(1234567890000);
      mockedUtilities.getMerchantSignature.mockReturnValue('mocked-signature');
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should make successful webhook call and return response', async () => {
      const mockResponse: AxiosResponse = {
        data: { success: true, balance: 1000 },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await service.call(merchant, mockPayload);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        merchant.webhookUrl,
        mockPayload,
        {
          headers: {
            'x-merchant-id': 'test-merchant-id',
            'x-timestamp': '1234567890',
            'x-nonce': '6d6f636b65646279746573313233343536',
            'x-sign': 'mocked-signature',
          },
          timeout: 3_000,
        },
      );

      expect(mockedUtilities.getMerchantSignature).toHaveBeenCalledWith(
        merchant,
        '1234567890',
        expect.objectContaining({
          ...mockPayload,
          'x-merchant-id': 'test-merchant-id',
          'x-timestamp': '1234567890',
          'x-nonce': '6d6f636b65646279746573313233343536',
        }),
      );

      expect(result).toEqual(mockResponse);
    });

    it('should handle axios error and return error response', async () => {
      const mockError = {
        response: {
          data: { error: 'Bad Request', message: 'Invalid payload' },
        },
      };

      mockedAxios.post.mockRejectedValue(mockError);

      const result = await service.call(merchant, mockPayload);

      expect(loggerWarnSpy).toHaveBeenCalledWith(
        `Merchant ID: test-merchant-id; Webhook call failed: ${JSON.stringify(mockError.response.data)}`,
      );

      expect(result).toEqual({
        data: {
          balance: 0,
          error_code: 'INTERNAL_ERROR',
          error_description: JSON.stringify(mockError.response.data),
        },
      });
    });

    it('should handle axios error without response data', async () => {
      const mockError = {
        response: {},
      };

      mockedAxios.post.mockRejectedValue(mockError);

      const result = await service.call(merchant, mockPayload);

      expect(loggerWarnSpy).toHaveBeenCalledWith(
        `Merchant ID: test-merchant-id; Webhook call failed: undefined`,
      );

      expect(result).toEqual({
        data: {
          balance: 0,
          error_code: 'INTERNAL_ERROR',
          error_description: 'undefined',
        },
      });
    });

    it('should handle network error without response', async () => {
      const mockError = new Error('Network Error');

      mockedAxios.post.mockRejectedValue(mockError);

      const result = await service.call(merchant, mockPayload);

      expect(loggerWarnSpy).toHaveBeenCalledWith(
        `Merchant ID: test-merchant-id; Webhook call failed: undefined`,
      );

      expect(result).toEqual({
        data: {
          balance: 0,
          error_code: 'INTERNAL_ERROR',
          error_description: 'undefined',
        },
      });
    });
  });

  describe('generateSignature', () => {
    beforeEach(() => {
      const mockResponse: AxiosResponse = {
        data: { success: true, balance: 1000 },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockedAxios.post.mockResolvedValue(mockResponse);
      mockedCrypto.randomBytes.mockReturnValue(
        // @ts-expect-error ArrayBuffer
        Buffer.from('mockedbytes123456'),
      );
      jest.spyOn(Date, 'now').mockReturnValue(1234567890000);
      mockedUtilities.getMerchantSignature.mockReturnValue('mocked-signature');
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should generate correct headers with signature', async () => {
      const mockPayload = { amount: 100, currency: 'USD' };

      await service.call(merchant, mockPayload);

      expect(mockedCrypto.randomBytes).toHaveBeenCalledWith(16);
      expect(mockedUtilities.getMerchantSignature).toHaveBeenCalledWith(
        merchant,
        '1234567890',
        expect.objectContaining({
          ...mockPayload,
          'x-merchant-id': 'test-merchant-id',
          'x-timestamp': '1234567890',
          'x-nonce': '6d6f636b65646279746573313233343536',
        }),
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        merchant.webhookUrl,
        mockPayload,
        {
          headers: {
            'x-merchant-id': 'test-merchant-id',
            'x-timestamp': '1234567890',
            'x-nonce': '6d6f636b65646279746573313233343536',
            'x-sign': 'mocked-signature',
          },
          timeout: 3_000,
        },
      );
    });

    it('should generate different nonce for each call', async () => {
      const mockPayload = { amount: 100, currency: 'USD' };

      mockedCrypto.randomBytes
        // @ts-expect-error ArrayBuffer
        .mockReturnValueOnce(Buffer.from('first-nonce'))
        // @ts-expect-error ArrayBuffer
        .mockReturnValueOnce(Buffer.from('second-nonce'));

      await service.call(merchant, mockPayload);
      await service.call(merchant, mockPayload);

      expect(mockedCrypto.randomBytes).toHaveBeenCalledTimes(2);

      const firstCallHeaders = mockedAxios.post.mock.calls[0][2]?.headers || {};
      const secondCallHeaders =
        mockedAxios.post.mock.calls[1][2]?.headers || {};

      expect(firstCallHeaders['x-nonce']).toBe('66697273742d6e6f6e6365');
      expect(secondCallHeaders['x-nonce']).toBe('7365636f6e642d6e6f6e6365');
    });

    it('should use current timestamp for each call', async () => {
      const mockPayload = { amount: 100, currency: 'USD' };

      jest
        .spyOn(Date, 'now')
        .mockReturnValueOnce(1000000000000)
        .mockReturnValueOnce(2000000000000);

      await service.call(merchant, mockPayload);
      await service.call(merchant, mockPayload);

      const firstCallHeaders = mockedAxios.post.mock.calls[0][2]?.headers || {};
      const secondCallHeaders =
        mockedAxios.post.mock.calls[1][2]?.headers || {};

      expect(firstCallHeaders['x-timestamp']).toBe('1000000000');
      expect(secondCallHeaders['x-timestamp']).toBe('2000000000');
    });
  });

  describe('integration with different payload types', () => {
    beforeEach(() => {
      mockedCrypto.randomBytes.mockReturnValue(
        // @ts-expect-error ArrayBuffer
        Buffer.from('mockedbytes123456'),
      );
      jest.spyOn(Date, 'now').mockReturnValue(1234567890000);
      mockedUtilities.getMerchantSignature.mockReturnValue('mocked-signature');
      mockedAxios.post.mockResolvedValue({
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      });
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should handle empty payload object', async () => {
      const result = await service.call(merchant, {});

      expect(mockedAxios.post).toHaveBeenCalledWith(
        merchant.webhookUrl,
        {},
        expect.any(Object),
      );

      expect(result.data).toEqual({ success: true });
    });

    it('should handle complex nested payload', async () => {
      const complexPayload = {
        transaction: {
          id: 'txn-123',
          amount: 100.5,
          currency: 'USD',
          metadata: {
            gameId: 'game-456',
            playerId: 'player-789',
          },
        },
        timestamp: new Date().toISOString(),
      };

      const result = await service.call(merchant, complexPayload);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        merchant.webhookUrl,
        complexPayload,
        expect.any(Object),
      );

      expect(mockedUtilities.getMerchantSignature).toHaveBeenCalledWith(
        merchant,
        '1234567890',
        expect.objectContaining({
          ...complexPayload,
          'x-merchant-id': 'test-merchant-id',
          'x-timestamp': '1234567890',
          'x-nonce': '6d6f636b65646279746573313233343536',
        }),
      );

      expect(result.data).toEqual({ success: true });
    });

    it('should handle payload with special characters', async () => {
      const specialPayload = {
        message: 'Special chars: !@#$%^&*(){}[]',
        unicode: '🎮🎯💰',
        escaped: 'Line 1\nLine 2\tTabbed',
      };

      const result = await service.call(merchant, specialPayload);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        merchant.webhookUrl,
        specialPayload,
        expect.any(Object),
      );

      expect(result.data).toEqual({ success: true });
    });
  });

  describe('integration with real data', () => {
    it('should generate correct request structure with real transaction data', async () => {
      const realMerchant = new Merchant({
        merchantId: '019a96fe-a8d1-75c4-8291-8ec1419596a5',
        name: 'Real Merchant',
        secretKey: 'test-secret-key',
        webhookUrl: 'https://real-webhook.example.com/webhook',
      });

      const realPayload = {
        action: 'BET',
        amount: 1,
        currency: 'USD',
        game_id: '019a5867-fb58-7b6f-b0b1-a14718db3085',
        is_round_closed: false,
        player_id: '8690a8c1-1e15-4724-a445-a30826f7a783',
        round_id: 'llr_1764168559678_225',
        session_id: '52d114ee-e6b5-440b-94a5-a352f7cd9f15',
        transaction_id: '019ac0a3-ecb8-7391-8eff-250c75fb054e',
      };

      // Mock specific values to match the real data
      const realTimestamp = 1764168562;
      const realNonce = '1235cb6811d605536af199affd6b1638';
      const expectedSignature = '4d613e1f7ddf935a5d4db748d4041570099cb39a';

      jest.spyOn(Date, 'now').mockReturnValue(realTimestamp * 1000);

      // Create a buffer from the hex string to simulate the actual nonce
      const nonceBuffer = Buffer.alloc(16);
      Buffer.from(realNonce, 'hex').copy(nonceBuffer);
      // @ts-expect-error ArrayBuffer
      mockedCrypto.randomBytes.mockReturnValue(nonceBuffer);
      mockedUtilities.getMerchantSignature.mockReturnValue(expectedSignature);

      const mockResponse: AxiosResponse = {
        data: { success: true, balance: 1000 },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await service.call(realMerchant, realPayload);

      // Verify the axios call was made with correct structure
      expect(mockedAxios.post).toHaveBeenCalledWith(
        realMerchant.webhookUrl,
        realPayload,
        {
          headers: {
            'x-merchant-id': realMerchant.merchantId,
            'x-timestamp': '1764168562',
            'x-nonce': realNonce,
            'x-sign': expectedSignature,
          },
          timeout: 3_000,
        },
      );

      // Verify signature generation was called with correct parameters
      expect(mockedUtilities.getMerchantSignature).toHaveBeenCalledWith(
        realMerchant,
        '1764168562',
        expect.objectContaining({
          ...realPayload,
          'x-merchant-id': realMerchant.merchantId,
          'x-timestamp': '1764168562',
          'x-nonce': realNonce,
        }),
      );

      // Verify the request structure matches the expected format
      const [url, body, config] = mockedAxios.post.mock.calls[0];

      expect(url).toBe('https://real-webhook.example.com/webhook');
      expect(body).toEqual(realPayload);

      expect(config?.headers).toEqual({
        'x-merchant-id': realMerchant.merchantId,
        'x-timestamp': '1764168562',
        'x-nonce': realNonce,
        'x-sign': expectedSignature,
      });

      expect(result).toEqual(mockResponse);

      jest.restoreAllMocks();
    });
  });
});
