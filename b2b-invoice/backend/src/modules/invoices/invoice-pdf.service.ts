import { Injectable } from '@nestjs/common';
import { Client, Invoice, InvoiceLine } from '@prisma/client';
import PDFDocument from 'pdfkit';

export type InvoiceWithLines = Invoice & { lines: InvoiceLine[]; client: Client };

@Injectable()
export class InvoicePdfService {
  async render(invoice: InvoiceWithLines): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(20).text(`Invoice ${invoice.number}`, { align: 'right' });
      doc.moveDown();
      doc.fontSize(12).text(`Bill to: ${invoice.client.name}`);
      if (invoice.client.email) {
        doc.text(invoice.client.email);
      }
      doc.moveDown();
      doc.text(`Status: ${invoice.status}`);
      doc.text(`Issued: ${invoice.issuedAt.toISOString().slice(0, 10)}`);
      if (invoice.dueDate) {
        doc.text(`Due: ${invoice.dueDate.toISOString().slice(0, 10)}`);
      }
      doc.moveDown();
      doc.fontSize(11).text('Lines', { underline: true });
      for (const line of invoice.lines) {
        const lineTotal = line.quantity * line.unitCents;
        doc.text(
          `${line.quantity} x ${line.description} — ${(lineTotal / 100).toFixed(2)} ${invoice.currency}`,
        );
      }
      doc.moveDown();
      doc.fontSize(12).text(
        `Total: ${(invoice.totalCents / 100).toFixed(2)} ${invoice.currency} (tax ${(invoice.taxCents / 100).toFixed(2)})`,
      );
      doc.end();
    });
  }
}
