'use client';

import { InvoiceTable } from '@/features/invoices/components/InvoiceTable';
import { useInvoices } from '@/features/invoices/hooks/useInvoices';

export default function InvoicesPage() {
  const { data, loading, error } = useInvoices();

  if (loading) {
    return <p className="text-sm text-[var(--muted)]">Chargement…</p>;
  }

  if (error) {
    return <p className="text-sm text-red-400">{error}</p>;
  }

  if (!data?.length) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">Factures</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">Aucune facture pour le moment.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Factures</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Liste des factures de votre organisation.</p>
      </div>
      <InvoiceTable invoices={data} />
    </div>
  );
}
