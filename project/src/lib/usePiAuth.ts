import { useState, useEffect, useCallback } from 'react';
import { initPi, resumeIncompletePayment } from '@/lib/pi-payments';

export function usePiAuth() {
  const [user, setUser] = useState<PiUser | null>(null);
  const [loading, setLoading] = useState(true);

  const authenticate = useCallback(async () => {
    if (!window.Pi) {
      setLoading(false);
      return null;
    }

    try {
      const scopes = ['username', 'payments'];
      const onIncompletePaymentFound = async (payment: PiPayment): Promise<PiPayment> => {
        console.log('Incomplete payment found:', payment);
        await resumeIncompletePayment(payment);
        return payment;
      };

      const auth = await window.Pi.authenticate(scopes, onIncompletePaymentFound);
      setUser(auth.user);
      setLoading(false);
      return auth;
    } catch (error) {
      console.error('Auth error:', error);
      setLoading(false);
      return null;
    }
  }, []);

  useEffect(() => {
    const tryInit = async () => {
      if (window.Pi) {
        await initPi();
        await authenticate();
      } else {
        setLoading(false);
      }
    };

    if (document.readyState === 'complete') {
      tryInit();
    } else {
      window.addEventListener('load', tryInit);
      return () => window.removeEventListener('load', tryInit);
    }
  }, [authenticate]);

  return { user, loading, authenticate };
}
