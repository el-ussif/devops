import { existsSync } from 'fs';
import * as path from 'path';
import { config } from 'dotenv';
import { PrismaClient, InvoiceStatus, PaymentStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

// Monorepo root `.env` when running `npm run db:seed` from `backend/` (optional; Docker injects DATABASE_URL).
const rootEnv = path.resolve(__dirname, '..', '..', '.env');
if (existsSync(rootEnv)) {
  config({ path: rootEnv });
}

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'password123';

async function main() {
  console.log('🌱 Seeding database…');

  await prisma.payment.deleteMany();
  await prisma.invoiceLine.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.client.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const org = await prisma.organization.create({
    data: { name: 'Acme Demo SARL' },
  });

  const owner = await prisma.user.create({
    data: {
      email: 'demo@acme.test',
      passwordHash,
      name: 'Alice Owner',
      role: UserRole.OWNER,
      organizationId: org.id,
    },
  });

  await prisma.user.create({
    data: {
      email: 'member@acme.test',
      passwordHash,
      name: 'Bob Member',
      role: UserRole.MEMBER,
      organizationId: org.id,
    },
  });

  const clientA = await prisma.client.create({
    data: {
      organizationId: org.id,
      name: 'Client Dupont SA',
      email: 'compta@dupont.example',
      phone: '+33 1 23 45 67 89',
    },
  });

  const clientB = await prisma.client.create({
    data: {
      organizationId: org.id,
      name: 'SARL Martin',
      email: 'contact@martin.example',
      phone: '+33 4 56 78 90 12',
    },
  });

  const clientC = await prisma.client.create({
    data: {
      organizationId: org.id,
      name: 'Auto-entrepreneur Karim',
      email: 'karim@mail.example',
    },
  });

  // Facture 1 — entièrement payée (lignes: 2 × 150€ + 1 × 50€ = 350€ HT, TVA 20% illustrative sur lignes)
  const inv1Lines = [
    { description: 'Prestation conseil (jours)', quantity: 2, unitCents: 15000, taxRate: 20 },
    { description: 'Frais de déplacement', quantity: 1, unitCents: 5000, taxRate: 20 },
  ];
  const inv1Sub = inv1Lines.reduce((s, l) => s + l.quantity * l.unitCents, 0);
  const inv1Tax = inv1Lines.reduce((s, l) => s + Math.round((l.quantity * l.unitCents * l.taxRate) / 100), 0);
  const inv1Total = inv1Sub + inv1Tax;

  const invoicePaid = await prisma.invoice.create({
    data: {
      organizationId: org.id,
      clientId: clientA.id,
      number: 'INV-00001',
      currency: 'EUR',
      status: InvoiceStatus.PAID,
      totalCents: inv1Total,
      taxCents: inv1Tax,
      paidCents: inv1Total,
      dueDate: new Date('2025-12-01'),
      issuedAt: new Date('2025-11-15'),
      lines: { create: inv1Lines },
    },
  });

  await prisma.payment.create({
    data: {
      invoiceId: invoicePaid.id,
      amountCents: inv1Total,
      status: PaymentStatus.COMPLETED,
      provider: 'mock',
      providerRef: 'mock-seed-001',
      paymentUrl: 'https://pay.example/mock/001',
      idempotencyKey: `seed:inv:${invoicePaid.id}:full`,
    },
  });

  // Facture 2 — paiement partiel
  const inv2Lines = [{ description: 'Abonnement annuel', quantity: 1, unitCents: 120000, taxRate: 20 }];
  const inv2Sub = 120000;
  const inv2Tax = Math.round((inv2Sub * 20) / 100);
  const inv2Total = inv2Sub + inv2Tax;
  const partialPaid = 60000;

  const invoicePartial = await prisma.invoice.create({
    data: {
      organizationId: org.id,
      clientId: clientB.id,
      number: 'INV-00002',
      currency: 'EUR',
      status: InvoiceStatus.PARTIAL,
      totalCents: inv2Total,
      taxCents: inv2Tax,
      paidCents: partialPaid,
      dueDate: new Date('2026-01-20'),
      issuedAt: new Date('2025-12-01'),
      lines: { create: inv2Lines },
    },
  });

  await prisma.payment.create({
    data: {
      invoiceId: invoicePartial.id,
      amountCents: partialPaid,
      status: PaymentStatus.COMPLETED,
      provider: 'mock',
      providerRef: 'mock-seed-002',
      idempotencyKey: `seed:inv:${invoicePartial.id}:partial`,
    },
  });

  // Facture 3 — envoyée, impayée + un paiement en attente (pour tester webhook)
  const inv3Lines = [
    { description: 'Licence logiciel Q1', quantity: 1, unitCents: 49900, taxRate: 20 },
  ];
  const inv3Sub = 49900;
  const inv3Tax = Math.round((inv3Sub * 20) / 100);
  const inv3Total = inv3Sub + inv3Tax;

  const invoiceSent = await prisma.invoice.create({
    data: {
      organizationId: org.id,
      clientId: clientC.id,
      number: 'INV-00003',
      currency: 'EUR',
      status: InvoiceStatus.SENT,
      totalCents: inv3Total,
      taxCents: inv3Tax,
      paidCents: 0,
      dueDate: new Date('2026-02-28'),
      issuedAt: new Date('2026-01-10'),
      lines: { create: inv3Lines },
    },
  });

  await prisma.payment.create({
    data: {
      invoiceId: invoiceSent.id,
      amountCents: inv3Total,
      status: PaymentStatus.PENDING,
      provider: 'mock',
      paymentUrl: 'https://pay.example/mock/pending',
      idempotencyKey: `seed:inv:${invoiceSent.id}:pending`,
    },
  });

  // Facture 4 — en retard (démo dashboard / relances)
  const inv4Lines = [{ description: 'Maintenance T4', quantity: 1, unitCents: 80000, taxRate: 20 }];
  const inv4Sub = 80000;
  const inv4Tax = Math.round((inv4Sub * 20) / 100);
  const inv4Total = inv4Sub + inv4Tax;

  await prisma.invoice.create({
    data: {
      organizationId: org.id,
      clientId: clientA.id,
      number: 'INV-00004',
      currency: 'EUR',
      status: InvoiceStatus.OVERDUE,
      totalCents: inv4Total,
      taxCents: inv4Tax,
      paidCents: 0,
      dueDate: new Date('2025-10-01'),
      issuedAt: new Date('2025-09-01'),
      lines: { create: inv4Lines },
    },
  });

  console.log('✅ Seed OK');
  console.log('');
  console.log('Organisation:', org.name, `(${org.id})`);
  console.log('Utilisateurs (mot de passe pour les deux):', DEMO_PASSWORD);
  console.log('  • Owner :', owner.email);
  console.log('  • Member: member@acme.test');
  console.log('');
  console.log('Clients:', 3, '| Factures:', 4, '| Paiements:', 4);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
