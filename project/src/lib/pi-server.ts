const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? '';
const EDGE_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/pi-payment-approval`;

async function runPaymentAction(
  paymentId: string,
  action: string,
  extra?: Record<string, unknown>,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentId, action, ...extra }),
    });
  } catch (e) {
    console.error(`[pi-server] ${action} request failed for ${paymentId}:`, e);
    throw new Error(`Could not reach the payment server to ${action} the payment.`);
  }

  const text = await res.text();
  console.log(`[pi-server] ${action} response for ${paymentId}: status=${res.status} body=${text}`);

  if (!res.ok) {
    throw new Error(`Payment ${action} failed on the server (status ${res.status}). ${text}`);
  }
}

export async function approvePayment(paymentId: string): Promise<void> {
  console.log('Approving payment:', paymentId);
  await runPaymentAction(paymentId, 'approve');
}

export async function completePayment(
  paymentId: string,
  txid: string,
  memo?: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  console.log('Completing payment:', paymentId, txid);
  await runPaymentAction(paymentId, 'complete', { txid, memo, metadata });
}
