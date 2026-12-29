import { authenticateWithPayments } from '@/lib/pi-payments';
import { approvePayment, completePayment } from '@/lib/pi-server';

export class PaymentCancelledError extends Error {
  constructor() {
    super('Payment cancelled');
    this.name = 'PaymentCancelledError';
  }
}

export interface PiCheckoutRequest {
  amount: number;
  memo: string;
  metadata: Record<string, unknown>;
}

export interface PiCheckoutResult {
  paymentId: string;
  txid: string;
}

export async function payWithPi(request: PiCheckoutRequest): Promise<PiCheckoutResult> {
  const pi = window.Pi;
  if (!pi) {
    throw new Error('Please open this app in the Pi Browser to pay.');
  }

  await authenticateWithPayments();

  return new Promise<PiCheckoutResult>((resolve, reject) => {
    pi.createPayment(
      {
        amount: Number(request.amount.toFixed(7)),
        memo: request.memo,
        metadata: request.metadata,
      },
      {
        onReadyForServerApproval: (paymentId) => {
          console.log('onReadyForServerApproval paymentId:', paymentId);
          approvePayment(paymentId).catch(reject);
        },
        onReadyForServerCompletion: (paymentId, txid) => {
          console.log('onReadyForServerCompletion paymentId:', paymentId, 'txid:', txid);
          completePayment(paymentId, txid, request.memo, request.metadata)
            .then(() => resolve({ paymentId, txid }))
            .catch(reject);
        },
        onCancel: () => reject(new PaymentCancelledError()),
        onError: (error) => reject(error),
      },
    );
  });
}
