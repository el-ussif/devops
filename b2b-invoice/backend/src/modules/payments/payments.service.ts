import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InvoiceStatus, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { InitPaymentDto } from './dto/init-payment.dto';
import { buildMockPaymentUrl } from './psp.mock';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async initPayment(user: AuthUser, dto: InitPaymentDto) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: dto.invoiceId, organizationId: user.organizationId },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }
    if (invoice.status === InvoiceStatus.PAID || invoice.status === InvoiceStatus.CANCELLED) {
      throw new BadRequestException('Invoice is not payable');
    }

    const remaining = invoice.totalCents - invoice.paidCents;
    if (remaining <= 0) {
      throw new BadRequestException('Nothing left to pay');
    }

    const amountCents = dto.amountCents ?? remaining;
    if (amountCents > remaining) {
      throw new BadRequestException('Amount exceeds remaining balance');
    }

    const idempotencyKey = `inv:${invoice.id}:amt:${amountCents}:${Date.now()}`;

    const payment = await this.prisma.payment.create({
      data: {
        invoiceId: invoice.id,
        amountCents,
        status: PaymentStatus.PENDING,
        provider: 'mock',
        idempotencyKey,
        paymentUrl: '',
      },
    });

    const paymentUrl = buildMockPaymentUrl(payment.id);
    const updated = await this.prisma.payment.update({
      where: { id: payment.id },
      data: { paymentUrl },
    });

    return {
      paymentId: updated.id,
      amountCents: updated.amountCents,
      paymentUrl: updated.paymentUrl,
      provider: updated.provider,
    };
  }

  async handleMockWebhook(paymentId: string, secret: string) {
    const expected = process.env.MOCK_WEBHOOK_SECRET ?? 'dev-webhook-secret';
    if (secret !== expected) {
      throw new ForbiddenException('Invalid webhook secret');
    }

    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { invoice: true },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    if (payment.status === PaymentStatus.COMPLETED) {
      return { ok: true, duplicate: true };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.COMPLETED,
          providerRef: `mock-${Date.now()}`,
        },
      });

      const invoice = await tx.invoice.findUnique({ where: { id: payment.invoiceId } });
      if (!invoice) {
        throw new NotFoundException('Invoice missing');
      }

      const newPaid = invoice.paidCents + payment.amountCents;
      let status: InvoiceStatus = InvoiceStatus.PARTIAL;
      if (newPaid >= invoice.totalCents) {
        status = InvoiceStatus.PAID;
      }

      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          paidCents: Math.min(newPaid, invoice.totalCents),
          status,
        },
      });
    });

    return { ok: true };
  }
}
