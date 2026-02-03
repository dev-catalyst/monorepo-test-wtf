export interface IJobQueue {
  add<T>(
    jobName: string,
    data: T,
    options?: { delay?: number; jobId?: string },
  ): Promise<void>;

  remove(jobId: string): Promise<void>;
}
