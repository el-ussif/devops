import { Injectable } from '@nestjs/common';
import { InvoiceStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(organizationId: string) {
    const invoices = await this.prisma.invoice.findMany({
      where: { organizationId },
      select: {
        status: true,
        totalCents: true,
        paidCents: true,
        currency: true,
      },
    });

    let outstandingCents = 0;
    const byStatus: Record<string, number> = {};
    for (const inv of invoices) {
      byStatus[inv.status] = (byStatus[inv.status] ?? 0) + 1;
      if (
        inv.status !== InvoiceStatus.PAID &&
        inv.status !== InvoiceStatus.CANCELLED &&
        inv.status !== InvoiceStatus.DRAFT
      ) {
        outstandingCents += Math.max(0, inv.totalCents - inv.paidCents);
      }
    }

    return {
      invoiceCount: invoices.length,
      outstandingCents,
      byStatus,
    };
  }
}
