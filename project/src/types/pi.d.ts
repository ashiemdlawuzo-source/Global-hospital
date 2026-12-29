interface PiPaymentData {
  amount: number;
  memo: string;
  metadata: Record<string, unknown>;
}

interface PiPaymentCallbacks {
  onReadyForServerApproval?: (paymentId: string) => void;
  onReadyForServerCompletion?: (paymentId: string, txid: string) => void;
  onCancel?: (paymentId: string) => void;
  onError?: (error: Error) => void;
}

interface PiPayment {
  identifier: string;
  user_uid: string;
  amount: number;
  memo: string;
  metadata: Record<string, unknown>;
  to_address: string;
  created_at: string;
  status: {
    developer_approved: boolean;
    transaction_verified: boolean;
    developer_completed: boolean;
    cancelled: boolean;
    user_cancelled: boolean;
  };
  transaction: null | { txid: string; verified: boolean; _link: string };
}

interface PiUser {
  uid: string;
  username: string;
}

interface PiScope {
  payments: boolean;
  username: boolean;
}

interface PiAuthResult {
  user: PiUser;
  scope: PiScope;
}

interface PiSDK {
  init: (options: { version: string; sandbox: boolean }) => Promise<void> | void;
  authenticate: (
    scopes: string[],
    onIncompletePaymentFound: (payment: PiPayment) => PiPayment | Promise<PiPayment>,
  ) => Promise<PiAuthResult>;
  createPayment: (data: PiPaymentData, callbacks: PiPaymentCallbacks) => Promise<PiPayment>;
  openShareDialog: (title: string, message: string) => void;
  nativeClose: (force: boolean) => void;
  cancelPayment: (paymentId: string) => void;
  platform: string;
}

interface Window {
  Pi?: PiSDK;
}

declare const window: Window & typeof globalThis;
