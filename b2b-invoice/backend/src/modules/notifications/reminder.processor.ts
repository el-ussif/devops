import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';

type ReminderJob = {
  invoiceId: string;
  kind: string;
};

@Processor('notifications')
export class ReminderProcessor extends WorkerHost {
  private readonly logger = new Logger(ReminderProcessor.name);

  async process(job: Job<ReminderJob>): Promise<{ ok: boolean }> {
    // Structured log — swap for pino/winston JSON in production
    this.logger.log(
      JSON.stringify({
        level: 'info',
        jobId: job.id,
        name: job.name,
        data: job.data,
      }),
    );
    return { ok: true };
  }
}
