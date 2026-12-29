import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle, Loader2, MapPin, Wallet, X } from 'lucide-react';
import { useCart } from '@/lib/use-cart';
import { payWithPi, PaymentCancelledError } from '@/lib/pi-checkout';
import { errorMessage, formatPi } from '@/lib/format';
import { saveOrder, type OrderItem } from '@/lib/my-history';
import type { DeliveryDetails, Product } from '@/types/marketplace';
import { deliveryOptionsFor, DeliveryCheckoutForm } from '@/components/delivery-checkout-form';
import { SellerFlag, VerifiedBadge, sellerLocation, sellerOf, isInternational } from '@/lib/seller';
import { cn } from '@/lib/utils';

export interface CheckoutLine {
  product: Product;
  quantity: number;
}

interface CheckoutFlowModalProps {
  open: boolean;
  onClose: () => void;
  products: Product[] | CheckoutLine[];
  quantity?: number;
  onSuccess: () => void;
  clearOnSuccess?: boolean;
}

function toLines(products: Product[] | CheckoutLine[], quantity: number): CheckoutLine[] {
  if (products.length === 0) return [];
  if ('quantity' in products[0]) return products as CheckoutLine[];
  return (products as Product[]).map((product) => ({ product, quantity }));
}

export function CheckoutFlowModal({ open, onClose, products, quantity = 1, onSuccess, clearOnSuccess = false }: CheckoutFlowModalProps) {
  const { clearCart } = useCart();
  const [delivery, setDelivery] = useState<DeliveryDetails | null>(null);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ txid: string; saveError: string | null } | null>(null);

  const lines = useMemo(() => toLines(products, quantity), [products, quantity]);
  const medicinesTotal = lines.reduce((sum, line) => sum + line.product.price_pi * line.quantity, 0);
  const deliveryFee = delivery?.method === 'courier'
    ? lines.reduce((max, line) => Math.max(max, Number(line.product.delivery_fee_pi) || 0), 0)
    : 0;
  const totalPi = medicinesTotal + deliveryFee;

  const firstSeller = lines.length > 0 ? sellerOf(lines[0].product) : null;
  const international = Boolean(delivery?.countryCode && firstSeller && isInternational(firstSeller, delivery.countryCode));

  if (!open) return null;

  const handlePay = async () => {
    if (!delivery || !firstSeller) return;
    setPaying(true);
    setError(null);
    try {
      const result = await payWithPi({
        amount: totalPi,
        memo: 'Global Hospital Purchase',
        metadata: {
          orderId: Date.now().toString(),
          deliveryMethod: delivery.method,
          deliveryCountry: delivery.countryCode,
          cartItems: lines.map((line) => ({
            productId: line.product.id,
            name: line.product.name,
            quantity: line.quantity,
          })),
        },
      });
      const orderItems: OrderItem[] = lines.map((line) => ({
        productId: line.product.id,
        name: line.product.name,
        quantity: line.quantity,
        pricePi: line.product.price_pi,
        sellerName: line.product.seller_name,
        sellerCountry: line.product.seller_country,
        chemistryId: line.product.chemistry_id,
        deliveryMethod: delivery.method,
        deliveryFeePi: delivery.method === 'courier' ? Number(line.product.delivery_fee_pi) || 0 : 0,
      }));
      const daysMax = firstSeller.deliveryDaysMax + (international ? 7 : 0);
      const expectedDate = new Date();
      expectedDate.setDate(expectedDate.getDate() + (delivery.method === 'pickup' ? 1 : daysMax));
      const saveError = await saveOrder({
        paymentId: result.paymentId,
        txid: result.txid,
        items: orderItems,
        totalPi,
        deliveryAddress: delivery.address,
        deliveryCountry: delivery.countryCode,
        deliveryMethod: delivery.method,
        deliveryFeePi: deliveryFee,
        expectedDeliveryAt: expectedDate.toISOString().slice(0, 10),
      });
      if (clearOnSuccess) clearCart();
      setReceipt({ txid: result.txid, saveError });
      onSuccess();
    } catch (err) {
      if (!(err instanceof PaymentCancelledError)) setError(errorMessage(err));
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">{receipt ? 'Payment complete' : 'Checkout'}</h2>
          <button onClick={onClose} aria-label="Close checkout" className="rounded-md p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        {receipt ? (
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-8 text-center">
            <CheckCircle className="h-14 w-14 text-emerald-500" />
            <p className="mt-4 text-lg font-semibold text-slate-900">Thank you. Your order has been placed.</p>
            <p className="mt-2 text-sm text-slate-600">Track it on the My Orders page.</p>
            <p className="mt-4 break-all rounded-md bg-slate-100 px-3 py-2 font-mono text-xs text-slate-600">Transaction: {receipt.txid}</p>
            {receipt.saveError && (
              <p role="alert" className="mt-4 text-sm text-amber-700">
                Your payment went through, but we could not add this order to your history. Keep the transaction ID above for reference.
              </p>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {firstSeller && (
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <span className="truncate">{firstSeller.name}</span>
                  {firstSeller.isVerified && <VerifiedBadge />}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                  <SellerFlag countryCode={firstSeller.countryCode} className="h-3 w-[18px] rounded-sm object-cover shadow-sm" />
                  Ships from {sellerLocation(firstSeller)}
                </p>
              </div>
            )}

            <ul className="mt-3 space-y-1.5">
              {lines.map((line) => (
                <li key={line.product.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate text-slate-900">{line.product.name} x{line.quantity}</span>
                  <span className="flex-shrink-0 font-medium text-slate-700">{formatPi(line.product.price_pi * line.quantity)} Pi</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-slate-200 pt-4">
              <DeliveryCheckoutForm
                options={deliveryOptionsFor({
                  deliveryFeePi: firstSeller?.deliveryFeePi ?? 0,
                  deliveryDaysMin: firstSeller?.deliveryDaysMin ?? 2,
                  deliveryDaysMax: firstSeller?.deliveryDaysMax ?? 3,
                  pickupAvailable: firstSeller?.pickupAvailable ?? false,
                  international,
                })}
                value={delivery}
                onChange={setDelivery}
              />
            </div>

            {international && (
              <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>This ships internationally. 7-14 days. May need customs clearance. Medicine shipping may be restricted.</span>
              </div>
            )}

            <div className="mt-4 space-y-1 border-t border-slate-200 pt-4 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Medicines</span>
                <span>{formatPi(medicinesTotal)} Pi</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Delivery fee</span>
                <span>{deliveryFee === 0 ? 'Free' : `${formatPi(deliveryFee)} Pi`}</span>
              </div>
              <div className="flex items-center justify-between text-base font-bold text-slate-900">
                <span>Total</span>
                <span className="text-sky-700">{formatPi(totalPi)} Pi</span>
              </div>
            </div>

            {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}

            <button
              onClick={handlePay}
              disabled={paying || !delivery}
              className={cn(
                'mt-4 mb-1 flex w-full items-center justify-center gap-2 rounded-lg px-6 py-3 font-semibold text-white transition-colors',
                delivery ? 'bg-sky-600 hover:bg-sky-700' : 'cursor-not-allowed bg-slate-300 text-slate-500',
              )}
            >
              {paying ? <Loader2 className="h-5 w-5 animate-spin" /> : <Wallet className="h-5 w-5" />}
              {paying ? 'Processing...' : delivery ? `Pay ${formatPi(totalPi)} Pi` : 'Choose delivery to continue'}
            </button>
            {!delivery && (
              <p className="mb-1 flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" />
                Choose your country, address and delivery method first.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
