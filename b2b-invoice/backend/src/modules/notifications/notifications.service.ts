import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

@Injectable()
export class NotificationsService {
  constructor(@InjectQueue('notifications') private readonly notificationsQueue: Queue) {}

  /** Enqueues follow-up work (email, second reminder, etc.) — processed asynchronously. */
  async enqueueInvoiceSentReminder(invoiceId: string) {
    await this.notificationsQueue.add(
      'invoice.sent',
      { invoiceId, kind: 'INVOICE_SENT' },
      { removeOnComplete: 100, attempts: 3, backoff: { type: 'exponential', delay: 2000 } },
    );
  }
}
