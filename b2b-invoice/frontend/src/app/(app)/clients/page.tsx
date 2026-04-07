'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api-client';

type Client = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
};

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Client[]>('/clients')
      .then(setClients)
      .catch(() => setError('Impossible de charger les clients.'));
  }, []);

  if (error) {
    return <p className="text-sm text-red-400">{error}</p>;
  }

  if (!clients) {
    return <p className="text-sm text-[var(--muted)]">Chargement…</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Clients</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Contacts facturés par votre organisation.</p>
      </div>
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[var(--card)]/60">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 bg-black/20 text-xs uppercase tracking-wide text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Téléphone</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.id} className="border-b border-white/5 last:border-0">
                <td className="px-4 py-3">{c.name}</td>
                <td className="px-4 py-3">{c.email ?? '—'}</td>
                <td className="px-4 py-3">{c.phone ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
