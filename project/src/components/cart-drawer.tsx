import { ShoppingCart, X } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '@/lib/use-cart';
import { formatPi } from '@/lib/format';
import { CheckoutFlowModal } from '@/components/checkout-flow-modal';

export function CartDrawer() {
  const { items, totalPi, isOpen, closeCart, setQuantity } = useCart();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [justPaid, setJustPaid] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setCheckoutOpen(false);
    closeCart();
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-slate-900/40" onClick={handleClose} />
      <aside className="relative ml-auto flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-slide-in-right">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">Your Cart</h2>
          <button
            onClick={handleClose}
            aria-label="Close cart"
            className="rounded-md p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {justPaid || items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center text-slate-500">
            <ShoppingCart className="mb-3 h-12 w-12 text-slate-300" />
            <p className="text-sm">{justPaid ? 'Order placed. Thank you!' : 'Your cart is empty'}</p>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {items.map((item) => (
                <div key={item.productId} className="flex gap-3 rounded-xl border border-slate-200 p-3">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-16 w-16 flex-shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate text-sm font-semibold text-slate-900">{item.name}</h4>
                    <p className="mt-1 text-xs text-slate-600">
                      {formatPi(item.pricePi)} Pi each
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        onClick={() => setQuantity(item.productId, item.quantity - 1)}
                        aria-label={`Decrease ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-sm font-semibold text-slate-900">{item.quantity}</span>
                      <button
                        onClick={() => setQuantity(item.productId, item.quantity + 1)}
                        disabled={item.quantity >= item.stock}
                        aria-label={`Increase ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
                      >
                        +
                      </button>
                      <button
                        onClick={() => setQuantity(item.productId, 0)}
                        aria-label={`Remove ${item.name}`}
                        className="ml-auto text-red-500 transition-colors hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 px-5 py-4">
              <div className="flex items-center justify-between text-base">
                <span className="font-bold text-slate-900">Subtotal</span>
                <span className="font-bold text-sky-700">{formatPi(totalPi)} Pi</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">Delivery fee is added at checkout.</p>
              <button
                onClick={() => setCheckoutOpen(true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-sky-700"
              >
                Checkout
              </button>
            </div>
          </>
        )}

        {checkoutOpen && items.length > 0 && (
          <CheckoutFlowModal
            open={checkoutOpen}
            onClose={() => {
              setCheckoutOpen(false);
              setJustPaid(false);
            }}
            products={items.map((item) => ({ product: item.product, quantity: item.quantity }))}
            clearOnSuccess
            onSuccess={() => setJustPaid(true)}
          />
        )}
      </aside>
    </div>
  );
}
