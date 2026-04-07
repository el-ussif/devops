import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { ReminderProcessor } from './reminder.processor';

@Module({
  imports: [BullModule.registerQueue({ name: 'notifications' })],
  providers: [NotificationsService, ReminderProcessor],
  exports: [NotificationsService],
})
export class NotificationsModule {}
