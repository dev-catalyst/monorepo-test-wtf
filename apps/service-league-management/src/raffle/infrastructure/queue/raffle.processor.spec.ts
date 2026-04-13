import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { DIToken } from '../../../common/di-tokens';
import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { ISmarticoGateway } from '../../application/boundaries/smartico-gateway.interface';
import { RaffleProcessor, SEND_RAFFLE_TICKETS_JOB } from './raffle.processor';

describe('RaffleProcessor', () => {
  let processor: RaffleProcessor;

  const mockSmarticoGateway: jest.Mocked<ISmarticoGateway> = {
    sendTickets: jest.fn(),
  };

  const mockRaffleTicket = {
    findUnique: jest.fn(),
    update: jest.fn(),
  };

  const mockDbClient = {
    raffleTicket: mockRaffleTicket,
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config: Record<string, string> = {
        SMARTICO_RAFFLE_ID: '123',
        SMARTICO_BRAND_ID: 'test-brand',
      };
      return config[key];
    }),
  };

  const createJob = (overrides?: Partial<any>) => ({
    name: SEND_RAFFLE_TICKETS_JOB,
    data: {
      logId: 'log-id',
      playerId: 'p1',
      tickets: 5,
      transactionId: 'tx1',
    },
    attemptsMade: 0,
    opts: {
      attempts: 3,
    },
    ...overrides,
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RaffleProcessor,
        {
          provide: DIToken.SMARTICO_GATEWAY,
          useValue: mockSmarticoGateway,
        },
        {
          provide: DatabaseClient,
          useValue: mockDbClient,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    processor = module.get(RaffleProcessor);

    jest.clearAllMocks();
  });

  it('should send tickets and mark as sent', async () => {
    mockSmarticoGateway.sendTickets.mockResolvedValue();
    mockRaffleTicket.findUnique.mockResolvedValue({ id: 'log-id' });

    const job = createJob();

    await processor.process(job as any);

    expect(mockRaffleTicket.findUnique).toHaveBeenCalledWith({
      where: { id: 'log-id' },
    });
    expect(mockSmarticoGateway.sendTickets).toHaveBeenCalled();
    expect(mockRaffleTicket.update).toHaveBeenCalledWith({
      where: { id: 'log-id' },
      data: { status: 'sent', updated_at: expect.any(Date) },
    });
  });

  it('should ignore unrelated job', async () => {
    const job = createJob({ name: 'other-job' });

    await processor.process(job as any);

    expect(mockSmarticoGateway.sendTickets).not.toHaveBeenCalled();
    expect(mockRaffleTicket.update).not.toHaveBeenCalled();
  });

  it('should skip invalid payload', async () => {
    const job = createJob({
      data: {
        logId: null,
        playerId: null,
        transactionId: null,
      },
    });

    await processor.process(job as any);

    expect(mockSmarticoGateway.sendTickets).not.toHaveBeenCalled();
  });

  it('should skip if record not found (rolled back transaction)', async () => {
    mockRaffleTicket.findUnique.mockResolvedValue(null);

    const job = createJob();

    await processor.process(job as any);

    expect(mockSmarticoGateway.sendTickets).not.toHaveBeenCalled();
    expect(mockRaffleTicket.update).not.toHaveBeenCalled();
  });

  it('should retry and NOT mark failed before last attempt', async () => {
    mockRaffleTicket.findUnique.mockResolvedValue({ id: 'log-id' });
    mockSmarticoGateway.sendTickets.mockRejectedValue(
      new Error('Smartico failed'),
    );

    const job = createJob({
      attemptsMade: 0,
      opts: { attempts: 3 },
    });

    await expect(processor.process(job as any)).rejects.toThrow();

    expect(mockRaffleTicket.update).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'failed' }),
      }),
    );
  });

  it('should mark failed on last attempt', async () => {
    mockRaffleTicket.findUnique.mockResolvedValue({ id: 'log-id' });
    mockSmarticoGateway.sendTickets.mockRejectedValue(
      new Error('Smartico failed'),
    );

    const job = createJob({
      attemptsMade: 2,
      opts: { attempts: 3 },
    });

    await expect(processor.process(job as any)).rejects.toThrow();

    expect(mockRaffleTicket.update).toHaveBeenCalledWith({
      where: { id: 'log-id' },
      data: { status: 'failed', updated_at: expect.any(Date) },
    });
  });
});
