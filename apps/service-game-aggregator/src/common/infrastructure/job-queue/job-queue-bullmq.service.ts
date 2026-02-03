import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';

import { Queue } from 'bullmq';

import { IJobQueue } from '../../application/job-queue.interface';
import { DIToken } from '../../di-tokens';

@Injectable()
export class JobQueueBullMQService implements IJobQueue {
  private readonly _logger = new Logger(JobQueueBullMQService.name);

  constructor(
    @InjectQueue(DIToken.JOB_DISPATCHER)
    private readonly _queue: Queue,
  ) {}

  async add<T>(
    jobName: string,
    data: T,
    options?: { delay?: number; jobId?: string },
  ): Promise<void> {
    if (options?.jobId) {
      const existingJob = await this._queue.getJob(options.jobId);
      if (existingJob) {
        await existingJob.remove();
        this._logger.debug(
          `Removed existing job ${options.jobId} for reschedule`,
        );
      }
    }

    await this._queue.add(jobName, data, options);
    this._logger.log(
      `Job added: ${jobName}${options?.jobId ? ` (id: ${options.jobId})` : ''}${options?.delay ? ` (delay: ${options.delay}ms)` : ''}`,
    );
  }

  async remove(jobId: string): Promise<void> {
    const job = await this._queue.getJob(jobId);
    if (job) {
      await job.remove();
      this._logger.log(`Job removed: ${jobId}`);
    }
  }
}
