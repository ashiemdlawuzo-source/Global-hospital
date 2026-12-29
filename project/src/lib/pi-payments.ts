import { approvePayment, completePayment } from '@/lib/pi-server';

let piInitialized = false;

export async function initPi(): Promise<void> {
  if (!window.Pi) {
    alert('Please open this app in the Pi Browser to continue.');
    return;
  }
  if (piInitialized) return;
  await window.Pi.init({ version: '2.0', sandbox: true });
  piInitialized = true;
}

export async function resumeIncompletePayment(payment: PiPayment): Promise<void> {
  console.log('Resuming incomplete payment:', payment.identifier, payment.status);

  if (!payment.status.developer_approved) {
    console.log('Resuming: approving incomplete payment', payment.identifier);
    await approvePayment(payment.identifier);
  }

  if (payment.transaction?.txid && !payment.status.developer_completed) {
    console.log('Resuming: completing incomplete payment', payment.identifier, payment.transaction.txid);
    await completePayment(
      payment.identifier,
      payment.transaction.txid,
      payment.memo,
      payment.metadata,
    );
  }
}

export async function authenticateWithPayments() {
  if (!window.Pi) {
    alert('Please open this app in the Pi Browser to pay.');
    throw new Error('Pi SDK not available');
  }

  await initPi();

  const scopes = ['username', 'payments'];
  const onIncompletePaymentFound = async (payment: PiPayment): Promise<PiPayment> => {
    try {
      await resumeIncompletePayment(payment);
    } catch (err) {
      console.error('Failed to resume incomplete payment:', err);
    }
    return payment;
  };

  const auth = await window.Pi.authenticate(scopes, onIncompletePaymentFound);
  console.log('Auth success with payments scope', auth);
  return auth;
}
