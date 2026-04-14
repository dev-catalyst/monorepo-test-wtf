import type { IActivateGameSessionCommand } from '../../application/commands/activate-game-session-command.service';
import { GameSessionControllerKafka } from './game-session.controller';

jest.mock('@sentry/nestjs', () => ({
  SentryTraced: () => () => undefined,
}));

describe('GameSessionControllerKafka', () => {
  let controller: GameSessionControllerKafka;
  let command: jest.Mocked<IActivateGameSessionCommand>;

  beforeEach(() => {
    command = {
      execute: jest.fn().mockResolvedValue(undefined),
    };
    controller = new GameSessionControllerKafka(command);
  });

  it('activates session for payload id', async () => {
    await controller.handleGameSessionInitialized({ id: 'session-1' });

    expect(command.execute).toHaveBeenCalledWith(
      expect.objectContaining({ gameSessionId: 'session-1' }),
    );
  });

  it('propagates command failures so KafkaExceptionFilter can handle them', async () => {
    const error = new Error('boom');
    command.execute.mockRejectedValueOnce(error);

    await expect(
      controller.handleGameSessionInitialized({ id: 'session-2' }),
    ).rejects.toBe(error);
  });
});
