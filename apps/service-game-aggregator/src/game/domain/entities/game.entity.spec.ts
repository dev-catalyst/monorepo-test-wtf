import { Currency } from '@wtfstudios/common';

import { Game } from './game.entity';

describe('Game', () => {
  const baseProps = {
    gameId: 'game-1',
    name: 'Test Game',
    image: 'https://example.com/image.png',
    type: 'slots',
    isEncrypted: true,
    url: 'https://launcher.example.com',
    currencies: [Currency.USD, Currency.EUR],
  };

  it('creates a game with all properties', () => {
    const game = new Game(baseProps);

    expect(game.gameId).toBe('game-1');
    expect(game.name).toBe('Test Game');
    expect(game.image).toBe('https://example.com/image.png');
    expect(game.type).toBe('slots');
    expect(game.isEncrypted).toBe(true);
    expect(game.url).toBe('https://launcher.example.com');
    expect(game.currencies).toEqual([Currency.USD, Currency.EUR]);
  });

  it('defaults isEncrypted to false when not provided', () => {
    const game = new Game({
      name: 'Test Game',
      image: 'img.png',
      type: 'slots',
    });

    expect(game.isEncrypted).toBe(false);
  });

  it('defaults currencies to empty array when not provided', () => {
    const game = new Game({
      name: 'Test Game',
      image: 'img.png',
      type: 'slots',
    });

    expect(game.currencies).toEqual([]);
  });

  it('defaults url to undefined when not provided', () => {
    const game = new Game({
      name: 'Test Game',
      image: 'img.png',
      type: 'slots',
    });

    expect(game.url).toBeUndefined();
  });

  it('does not assign gameId when not provided', () => {
    const game = new Game({
      name: 'Test Game',
      image: 'img.png',
      type: 'slots',
    });

    expect(game.gameId).toBeUndefined();
  });
});
