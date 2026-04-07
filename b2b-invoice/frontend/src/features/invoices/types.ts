export type InvoiceListItem = {
  id: string;
  number: string;
  status: string;
  totalCents: number;
  paidCents: number;
  currency: string;
  issuedAt: string;
  client: { id: string; name: string };
};
