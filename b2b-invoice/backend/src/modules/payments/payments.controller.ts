import { Body, Controller, Post } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { InitPaymentDto } from './dto/init-payment.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('init')
  init(@CurrentUser() user: AuthUser, @Body() dto: InitPaymentDto) {
    return this.payments.initPayment(user, dto);
  }
}
