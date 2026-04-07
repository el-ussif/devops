import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { ClientsController } from './clients.controller';
import { ClientsService } from './clients.service';
import { InvoicePdfService } from './invoice-pdf.service';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';

@Module({
  imports: [NotificationsModule],
  controllers: [InvoicesController, ClientsController],
  providers: [InvoicesService, ClientsService, InvoicePdfService],
  exports: [InvoicesService],
})
export class InvoicesModule {}
