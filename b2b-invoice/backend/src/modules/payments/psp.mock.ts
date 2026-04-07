/**
 * PSP mock — replace with a real adapter (Stripe, Flutterwave, etc.)
 * implementing the same interface for production traffic.
 */
export function buildMockPaymentUrl(paymentId: string): string {
  const base = process.env.PUBLIC_APP_URL ?? 'http://localhost';
  return `${base}/pay/mock?pid=${encodeURIComponent(paymentId)}`;
}
