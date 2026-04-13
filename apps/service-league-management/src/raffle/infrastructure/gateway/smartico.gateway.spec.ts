import { HttpService } from '@nestjs/axios';
import { Test, TestingModule } from '@nestjs/testing';

import { of, throwError } from 'rxjs';

import { SmarticoGateway } from './smartico.gateway';

describe('SmarticoGateway', () => {
  let gateway: SmarticoGateway;
  const mockPost = jest.fn();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SmarticoGateway,
        {
          provide: HttpService,
          useValue: { post: mockPost },
        },
      ],
    }).compile();

    gateway = module.get(SmarticoGateway);
    jest.clearAllMocks();
  });

  it('should send tickets', async () => {
    mockPost.mockReturnValue(of({ data: {} }));

    await gateway.sendTickets({
      eid: 'eid',
      raffle_id: 1,
      ext_brand_id: 'brand',
      users: [{ ext_user_id: 'u1', tickets_count: 2 }],
    });

    expect(mockPost).toHaveBeenCalledWith(
      '/api/external/raffle/tickets/v1',
      expect.objectContaining({ eid: 'eid' }),
    );
  });

  it('should throw on failure', async () => {
    mockPost.mockReturnValue(
      throwError(() => ({
        response: { data: { message: 'error' } },
      })),
    );

    await expect(
      gateway.sendTickets({
        eid: 'eid',
        raffle_id: 1,
        ext_brand_id: 'brand',
        users: [{ ext_user_id: 'u1', tickets_count: 2 }],
      }),
    ).rejects.toThrow();
  });
});
