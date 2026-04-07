import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InvoiceStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { InvoicePdfService } from './invoice-pdf.service';

@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pdf: InvoicePdfService,
    private readonly notifications: NotificationsService,
  ) {}

  private computeTotals(lines: CreateInvoiceDto['lines']) {
    let subtotal = 0;
    let taxCents = 0;
    for (const line of lines) {
      const lineSub = line.quantity * line.unitCents;
      const rate = line.taxRate ?? 0;
      subtotal += lineSub;
      taxCents += Math.round((lineSub * rate) / 100);
    }
    return { totalCents: subtotal + taxCents, taxCents };
  }

  async nextInvoiceNumber(organizationId: string): Promise<string> {
    const count = await this.prisma.invoice.count({ where: { organizationId } });
    return `INV-${(count + 1).toString().padStart(5, '0')}`;
  }

  async create(user: AuthUser, dto: CreateInvoiceDto) {
    const client = await this.prisma.client.findFirst({
      where: { id: dto.clientId, organizationId: user.organizationId },
    });
    if (!client) {
      throw new NotFoundException('Client not found');
    }

    const { totalCents, taxCents } = this.computeTotals(dto.lines);
    if (totalCents <= 0) {
      throw new BadRequestException('Invoice total must be positive');
    }

    const number = await this.nextInvoiceNumber(user.organizationId);

    const invoice = await this.prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.create({
        data: {
          organizationId: user.organizationId,
          clientId: client.id,
          number,
          totalCents,
          taxCents,
          status: InvoiceStatus.SENT,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          lines: {
            create: dto.lines.map((l) => ({
              description: l.description,
              quantity: l.quantity,
              unitCents: l.unitCents,
              taxRate: l.taxRate ?? 0,
            })),
          },
        },
        include: { lines: true, client: true },
      });
      return inv;
    });

    await this.notifications.enqueueInvoiceSentReminder(invoice.id);

    return invoice;
  }

  list(user: AuthUser) {
    return this.prisma.invoice.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { issuedAt: 'desc' },
      include: { client: true, lines: true },
    });
  }

  async getOne(user: AuthUser, id: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, organizationId: user.organizationId },
      include: { client: true, lines: true, payments: true },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }
    return invoice;
  }

  async getPdfBuffer(user: AuthUser, id: string): Promise<Buffer> {
    const invoice = await this.getOne(user, id);
    return this.pdf.render(invoice);
  }
}
