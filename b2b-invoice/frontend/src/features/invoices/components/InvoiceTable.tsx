'use client';

import Link from 'next/link';
import type { InvoiceListItem } from '../types';

type Props = {
  invoices: InvoiceListItem[];
};

export function InvoiceTable({ invoices }: Props) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[var(--card)]/60">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-white/10 bg-black/20 text-xs uppercase tracking-wide text-[var(--muted)]">
          <tr>
            <th className="px-4 py-3">Numéro</th>
            <th className="px-4 py-3">Client</th>
            <th className="px-4 py-3">Statut</th>
            <th className="px-4 py-3 text-right">Montant</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((inv) => (
            <tr key={inv.id} className="border-b border-white/5 last:border-0">
              <td className="px-4 py-3">
                <Link className="text-[var(--accent)] hover:underline" href={`/invoices/${inv.id}`}>
                  {inv.number}
                </Link>
              </td>
              <td className="px-4 py-3">{inv.client.name}</td>
              <td className="px-4 py-3">{inv.status}</td>
              <td className="px-4 py-3 text-right">
                {(inv.totalCents / 100).toFixed(2)} {inv.currency}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
