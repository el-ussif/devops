'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch, downloadAuthenticatedPdf } from '@/lib/api-client';

type InvoiceDetail = {
  id: string;
  number: string;
  status: string;
  totalCents: number;
  paidCents: number;
  currency: string;
  paymentUrl?: string | null;
  client: { name: string; email?: string | null };
  lines: { id: string; description: string; quantity: number; unitCents: number }[];
  payments: { id: string; status: string; amountCents: number; paymentUrl?: string | null }[];
};

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payLoading, setPayLoading] = useState(false);
  const [payUrl, setPayUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    apiFetch<InvoiceDetail>(`/invoices/${params.id}`)
      .then(setInvoice)
      .catch(() => setError('Facture introuvable.'));
  }, [params?.id]);

  async function downloadPdf() {
    if (!invoice) return;
    try {
      await downloadAuthenticatedPdf(`/invoices/${invoice.id}/pdf`, `invoice-${invoice.number}.pdf`);
    } catch {
      setError('Téléchargement PDF impossible.');
    }
  }

  async function initPayment() {
    if (!invoice) return;
    setPayLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ paymentUrl: string }>('/payments/init', {
        method: 'POST',
        body: JSON.stringify({ invoiceId: invoice.id }),
      });
      setPayUrl(res.paymentUrl);
    } catch {
      setError('Impossible d’initialiser le paiement.');
    } finally {
      setPayLoading(false);
    }
  }

  if (error && !invoice) {
    return <p className="text-sm text-red-400">{error}</p>;
  }

  if (!invoice) {
    return <p className="text-sm text-[var(--muted)]">Chargement…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Facture {invoice.number}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {invoice.client.name}
          {invoice.client.email ? ` · ${invoice.client.email}` : ''}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[var(--card)]/80 p-4">
          <p className="text-xs uppercase text-[var(--muted)]">Statut</p>
          <p className="mt-1 text-lg font-medium">{invoice.status}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[var(--card)]/80 p-4">
          <p className="text-xs uppercase text-[var(--muted)]">Total</p>
          <p className="mt-1 text-lg font-medium">
            {(invoice.totalCents / 100).toFixed(2)} {invoice.currency}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[var(--card)]/80 p-4">
          <p className="text-xs uppercase text-[var(--muted)]">Payé</p>
          <p className="mt-1 text-lg font-medium">
            {(invoice.paidCents / 100).toFixed(2)} {invoice.currency}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[var(--card)]/60 p-6">
        <p className="text-sm font-medium">Lignes</p>
        <ul className="mt-4 space-y-2 text-sm text-[var(--muted)]">
          {invoice.lines.map((l) => (
            <li key={l.id} className="flex justify-between border-b border-white/5 py-2">
              <span>
                {l.quantity} × {l.description}
              </span>
              <span>{((l.quantity * l.unitCents) / 100).toFixed(2)} {invoice.currency}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={downloadPdf}
          className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:bg-white/5"
        >
          Télécharger PDF
        </button>
        {invoice.status !== 'PAID' && invoice.status !== 'CANCELLED' ? (
          <button
            type="button"
            disabled={payLoading}
            onClick={initPayment}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {payLoading ? 'Préparation…' : 'Payer (mock)'}
          </button>
        ) : null}
      </div>

      {payUrl ? (
        <p className="text-sm text-[var(--muted)]">
          Lien de paiement mock :{' '}
          <a className="text-[var(--accent)] underline" href={payUrl}>
            {payUrl}
          </a>
        </p>
      ) : null}

      {invoice.payments?.length ? (
        <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-[var(--muted)]">
          <p className="font-medium text-white">Paiements</p>
          <ul className="mt-2 space-y-1">
            {invoice.payments.map((p) => (
              <li key={p.id}>
                {p.id} — {p.status} — {(p.amountCents / 100).toFixed(2)} €
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
