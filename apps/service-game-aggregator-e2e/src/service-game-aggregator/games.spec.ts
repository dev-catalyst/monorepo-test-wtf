import { ApiErrorCode } from '@wtfstudios/common';
import { Merchant } from '@wtfstudios/db-client-aggregator';

import { API } from '../support/helpers/axios';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { prisma } from '../support/helpers/prisma';

let merchant: Merchant;
function headers(params?: Record<string, any>): Record<string, string> {
  return getMerchantHeaders(merchant, { ...params });
}

describe('[/games/*]', () => {
  describe('GET /games', () => {
    it('should return list of games with pagination', async () => {
      merchant = (await prisma.merchant.findFirst()) as Merchant;
      const res = await API.get('/games', {
        headers: headers(),
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('items');
      expect(res.data).toHaveProperty('total');
      expect(res.data).toHaveProperty('page');
      expect(res.data).toHaveProperty('pageSize');
      expect(Array.isArray(res.data.items)).toBe(true);
    });

    it('should support pagination parameters', async () => {
      const params = {
        page: 1,
        pageSize: 5,
      };

      const res = await API.get('/games', {
        params,
        headers: headers(params),
      });

      expect(res.status).toBe(200);
      expect(res.data.page).toBe(1);
      expect(res.data.pageSize).toBe(5);
      expect(res.data.items.length).toBeLessThanOrEqual(5);
    });

    it('should return 401 when merchant id is missing', async () => {
      try {
        await API.get('/games');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });

    it('should return games with correct structure', async () => {
      const res = await API.get('/games', {
        headers: headers(),
      });

      expect(res.status).toBe(200);
      if (res.data.items.length > 0) {
        const game = res.data.items[0];
        expect(game).toHaveProperty('id');
        expect(game).toHaveProperty('name');
        expect(game).toHaveProperty('image');
        expect(game).toHaveProperty('type');
        expect(game).toHaveProperty('currencies');
        expect(Array.isArray(game.currencies)).toBe(true);
      }
    });
  });

  describe('POST /games/init', () => {
    it('should initialize game session successfully', async () => {
      const game = await prisma.game.findFirst();
      const initData = {
        id: game?.id,
        player_id: 'test-player-123',
        currency: 'USD',
        session_id: 'test-session-456',
        return_url: 'https://example.com/return',
        language: 'EN',
        is_demo: false,
      };

      const res = await API.post('/games/init', initData, {
        headers: headers(initData),
      });

      expect(res.data).toHaveProperty('url');
      expect(typeof res.data.url).toBe('string');
      expect(res.data.url).toMatch(/^https?:\/\/.+/);
    });

    it('should return 400 for invalid game initialization data', async () => {
      const invalidData = {
        id: '1',
        player_id: 'test-player-123',
        currency: 'INVALID',
        session_id: 'test-session-456',
        return_url: 'not-a-url',
        language: 'INVALID',
        is_demo: 'not-boolean',
      };

      try {
        await API.post('/games/init', invalidData, {
          headers: headers(invalidData),
        });
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 401 when merchant id is missing', async () => {
      const initData = {
        id: 'test-game-1',
        player_id: 'test-player-123',
        currency: 'USD',
        session_id: 'test-session-456',
        return_url: 'https://example.com/return',
        language: 'EN',
        is_demo: false,
      };

      try {
        await API.post('/games/init', initData);
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });

    it('should handle demo mode initialization', async () => {
      const game = await prisma.game.findFirst();
      const demoData = {
        id: game?.id,
        player_id: 'demo-player-123',
        currency: 'USD',
        session_id: 'demo-session-456',
        return_url: 'https://example.com/demo-return',
        language: 'EN',
        is_demo: true,
      };

      const res = await API.post('/games/init', demoData, {
        headers: headers(demoData),
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('url');
    });

    it('should return 404 for non-existent game', async () => {
      const initData = {
        id: 'non-existent-game',
        player_id: 'test-player-123',
        currency: 'USD',
        session_id: 'test-session-456',
        return_url: 'https://example.com/return',
        language: 'EN',
        is_demo: false,
      };

      try {
        await API.post('/games/init', initData, {
          headers: headers(initData),
        });
      } catch (error: any) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toHaveProperty(
          'code',
          ApiErrorCode.GAME_NOT_FOUND,
        );
      }
    });

    it('should validate required fields', async () => {
      const incompleteData = {
        id: 'test-game-1',
      };

      try {
        await API.post('/games/init', incompleteData, {
          headers: headers(incompleteData),
        });
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });
  });
});
