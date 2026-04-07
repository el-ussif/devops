import { Body, Controller, Post } from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';
import { MockWebhookDto } from './dto/mock-webhook.dto';
import { PaymentsService } from './payments.service';

@Controller('payments/webhooks')
export class PaymentWebhooksController {
  constructor(private readonly payments: PaymentsService) {}

  @Public()
  @Post('mock')
  mock(@Body() dto: MockWebhookDto) {
    return this.payments.handleMockWebhook(dto.paymentId, dto.secret);
  }
}
