'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api-client';
import type { InvoiceListItem } from '../types';

export function useInvoices() {
  const [data, setData] = useState<InvoiceListItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    apiFetch<InvoiceListItem[]>('/invoices')
      .then(setData)
      .catch(() => setError('Chargement des factures impossible.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}
