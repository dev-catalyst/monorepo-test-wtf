import { getQueueToken } from '@nestjs/bullmq';
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { DIToken } from '../../../common/di-tokens';
import { SEND_RAFFLE_TICKETS_JOB } from '../../infrastructure/queue/raffle.processor';
import { RewardRaffleTicketsCommand } from './reward-raffle-tickets.command';

describe('RewardRaffleTicketsCommand', () => {
  let command: RewardRaffleTicketsCommand;

  let mockDbContext: {
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
    raffleRepository: {
      get: jest.Mock;
      create: jest.Mock;
    };
  };

  const mockEventDispatcher = {
    dispatchEvents: jest.fn(),
  };

  const mockQueue = {
    add: jest.fn(),
  };

  beforeEach(async () => {
    mockDbContext = {
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      raffleRepository: {
        get: jest.fn(),
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RewardRaffleTicketsCommand,
        {
          provide: getQueueToken(DIToken.JOB_DISPATCHER),
          useValue: mockQueue,
        },
        {
          provide: DIToken.DB_CONTEXT,
          useValue: mockDbContext,
        },
        {
          provide: DIToken.EVENT_DISPATCHER,
          useValue: mockEventDispatcher,
        },
      ],
    }).compile();

    command = module.get(RewardRaffleTicketsCommand);

    jest.clearAllMocks();
  });

  it('should send tickets successfully', async () => {
    mockDbContext.raffleRepository.get.mockResolvedValue(null);
    mockDbContext.raffleRepository.create.mockResolvedValue({
      id: 'log-id',
    });

    const result = await command.execute({
      playerId: 'p1',
      raceId: 'r1',
      tickets: 5,
      transactionId: 'tx1',
    });

    expect(result.success).toBe(true);

    expect(mockQueue.add).toHaveBeenCalledWith(
      SEND_RAFFLE_TICKETS_JOB,
      expect.objectContaining({
        logId: 'log-id',
        playerId: 'p1',
        tickets: 5,
        transactionId: 'tx1',
      }),
      expect.objectContaining({
        jobId: 'tx1',
      }),
    );
  });

  it('should throw when tickets = 0', async () => {
    await expect(
      command.execute({
        playerId: 'p1',
        raceId: 'r1',
        tickets: 0,
        transactionId: 'tx1',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(mockQueue.add).not.toHaveBeenCalled();
  });

  it('should skip duplicate reward', async () => {
    mockDbContext.raffleRepository.get.mockResolvedValue({ id: 'existing' });

    const result = await command.execute({
      playerId: 'p1',
      raceId: 'r1',
      tickets: 5,
      transactionId: 'tx1',
    });

    expect(result.skipped).toBe(true);
    expect(mockQueue.add).not.toHaveBeenCalled();
  });

  it('should throw on queue failure', async () => {
    mockDbContext.raffleRepository.get.mockResolvedValue(null);
    mockDbContext.raffleRepository.create.mockResolvedValue({
      id: 'log-id',
    });

    mockQueue.add.mockRejectedValue(new Error('Queue failed'));

    await expect(
      command.execute({
        playerId: 'p1',
        raceId: 'r1',
        tickets: 5,
        transactionId: 'tx1',
      }),
    ).rejects.toThrow();
  });
});
