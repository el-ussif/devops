'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api-client';

type Summary = {
  invoiceCount: number;
  outstandingCents: number;
  byStatus: Record<string, number>;
};

export default function DashboardPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Summary>('/dashboard/summary')
      .then(setSummary)
      .catch(() => setError('Impossible de charger le tableau de bord.'));
  }, []);

  if (error) {
    return <p className="text-sm text-red-400">{error}</p>;
  }

  if (!summary) {
    return <p className="text-sm text-[var(--muted)]">Chargement des métriques…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Vue synthétique de votre activité.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[var(--card)]/80 p-6">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Factures</p>
          <p className="mt-2 text-3xl font-semibold">{summary.invoiceCount}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[var(--card)]/80 p-6">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Encours (hors brouillon)</p>
          <p className="mt-2 text-3xl font-semibold">
            {(summary.outstandingCents / 100).toFixed(2)} €
          </p>
        </div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[var(--card)]/60 p-6">
        <p className="text-sm font-medium">Répartition par statut</p>
        <ul className="mt-4 space-y-2 text-sm text-[var(--muted)]">
          {Object.entries(summary.byStatus).map(([k, v]) => (
            <li key={k} className="flex justify-between border-b border-white/5 py-1">
              <span>{k}</span>
              <span className="text-white">{v}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
