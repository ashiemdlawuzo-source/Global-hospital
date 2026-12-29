import { useState } from 'react';
import { Check, Loader2, MapPin, MessageCircle, Plus, Star, Zap } from 'lucide-react';
import { useCart } from '@/lib/use-cart';
import { payWithPi, PaymentCancelledError } from '@/lib/pi-checkout';
import { errorMessage, formatPi } from '@/lib/format';
import { getActorId } from '@/lib/actor';
import { openChat } from '@/lib/messaging';
import { saveOrder } from '@/lib/my-history';
import { CATEGORY_LABELS, type Product } from '@/types/marketplace';
import { SellerFlag, VerifiedBadge, sellerLocation, sellerOf } from '@/lib/seller';
import { CheckoutFlowModal } from '@/components/checkout-flow-modal';
import { cn } from '@/lib/utils';

interface ProductCardProps {
  product: Product;
}

interface Feedback {
  tone: 'success' | 'error';
  text: string;
}

function stockLabel(stock: number): string {
  if (stock === 0) return 'Out of stock';
  if (stock <= 5) return `Only ${stock} left`;
  return `${stock} in stock`;
}

export function ProductCard({ product }: ProductCardProps) {
  const { items, addItem } = useCart();
  const [paying, setPaying] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [chatting, setChatting] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const seller = sellerOf(product);

  const handleMessagePharmacy = async () => {
    if (!product.chemistry_id) return;
    setChatting(true);
    setFeedback(null);
    try {
      await openChat(getActorId(), 'pharmacy', product.chemistry_id, product.country);
    } catch (err) {
      setFeedback({ tone: 'error', text: errorMessage(err) });
    } finally {
      setChatting(false);
    }
  };

  const inCart = items.some((item) => item.productId === product.id);
  const outOfStock = product.stock === 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  const openDetail = () => {
    window.history.pushState({}, '', `/products/${product.id}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    setCheckoutOpen(true);
  };

  return (
    <>
      <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
        <button type="button" onClick={openDetail} className="relative block aspect-[4/3] cursor-pointer overflow-hidden bg-slate-100 text-left">
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm">
            {CATEGORY_LABELS[product.category]}
          </span>
        </button>

        <div className="flex flex-1 flex-col p-5">
          <button type="button" onClick={openDetail} className="text-left">
            <h3 className="font-semibold text-slate-900 group-hover:text-sky-700">{product.name}</h3>
          </button>
          <p className="mt-1 line-clamp-2 text-sm text-slate-600">{product.description}</p>

          <div className="mt-3 rounded-xl bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-slate-900">
                <span className="truncate">{seller.name}</span>
              </span>
              {seller.isVerified && <VerifiedBadge />}
            </div>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
              <SellerFlag countryCode={seller.countryCode} className="h-3 w-[18px] flex-shrink-0 rounded-sm object-cover shadow-sm" />
              <MapPin className="h-3 w-3 flex-shrink-0 text-slate-400" />
              <span className="truncate">{sellerLocation(seller)}</span>
            </p>
            <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-600">
              <Star className="h-3.5 w-3.5 flex-shrink-0 fill-amber-400 text-amber-400" />
              <span className="font-semibold text-slate-900">{seller.rating.toFixed(1)}</span>
              <span>({seller.salesCount} sales)</span>
            </p>
          </div>

          <div className="mt-auto pt-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">Price</div>
                <div className="font-bold text-slate-900">
                  {formatPi(product.price_pi)} <span className="text-sm font-medium text-slate-500">Pi</span>
                </div>
              </div>
              <span
                className={cn(
                  'rounded-full px-2.5 py-1 text-xs font-semibold',
                  outOfStock && 'bg-red-50 text-red-700',
                  lowStock && 'bg-amber-50 text-amber-800',
                  !outOfStock && !lowStock && 'bg-emerald-50 text-emerald-700',
                )}
              >
                {stockLabel(product.stock)}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                onClick={() => addItem(product)}
                disabled={outOfStock}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-sky-600 px-3 py-2.5 text-sm font-semibold text-sky-700 transition-colors hover:bg-sky-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
              >
                {inCart ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {inCart ? 'In cart' : 'Add to Cart'}
              </button>
              <button
                onClick={handleBuyNow}
                disabled={outOfStock || paying}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
              >
                {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                {paying ? 'Paying...' : 'Buy Now'}
              </button>
            </div>

            {product.chemistry_id && (
              <button
                onClick={handleMessagePharmacy}
                disabled={chatting}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500 px-3 py-2.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-60"
              >
                <MessageCircle className="h-4 w-4" />
                {chatting ? 'Opening...' : 'Message Pharmacy'}
              </button>
            )}

            {feedback && (
              <p
                role="status"
                className={cn(
                  'mt-3 text-sm font-medium',
                  feedback.tone === 'success' ? 'text-emerald-700' : 'text-red-600',
                )}
              >
                {feedback.text}
              </p>
            )}
          </div>
        </div>
      </article>

      <CheckoutFlowModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        products={[product]}
        quantity={1}
        onSuccess={() => {
          setCheckoutOpen(false);
          setFeedback({ tone: 'success', text: `Payment complete. ${product.name} ordered.` });
        }}
      />
    </>
  );
}
