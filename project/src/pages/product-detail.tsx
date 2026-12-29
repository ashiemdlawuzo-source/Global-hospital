import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Star,
  Store,
  Truck,
  Zap,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@/lib/use-query';
import { useCart } from '@/lib/use-cart';
import { countryName } from '@/lib/countries';
import { formatPi } from '@/lib/format';
import { getActorId } from '@/lib/actor';
import { openChat } from '@/lib/messaging';
import type { Product } from '@/types/marketplace';
import { SellerFlag, VerifiedBadge, deliveryDaysLabel, isInternational, sellerLocation, sellerOf } from '@/lib/seller';
import { CheckoutFlowModal } from '@/components/checkout-flow-modal';
import { StateMessage } from '@/components/state-message';
import { cn } from '@/lib/utils';

export function ProductDetailPage({ productId }: { productId: string }) {
  const loadProduct = useMemo(
    () => async () => {
      const result = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .maybeSingle();
      return {
        data: result.data ? [result.data as Product] : [],
        error: result.error ? { message: result.error.message } : null,
      };
    },
    [productId],
  );
  const { data: products, loading, error, reload } = useQuery<Product>(loadProduct);
  const product = products[0];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <StateMessage tone="loading" title="Loading medicine..." />
        </div>
      </div>
    );
  }
  if (error || !product) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <StateMessage
            tone="error"
            title={error ? 'We could not load this medicine' : 'Medicine not found'}
            description={error ?? undefined}
            onRetry={error ? reload : undefined}
          />
        </div>
      </div>
    );
  }

  return <ProductDetailContent product={product} />;
}

function ProductDetailContent({ product }: { product: Product }) {
  const { items, addItem } = useCart();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [chatting, setChatting] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const seller = sellerOf(product);
  const inCart = items.some((item) => item.productId === product.id);
  const outOfStock = product.stock === 0;

  const goBack = () => {
    window.history.pushState({}, '', '/products');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const handleMessageSeller = async () => {
    if (!product.chemistry_id) return;
    setChatting(true);
    setChatError(null);
    try {
      await openChat(getActorId(), 'pharmacy', product.chemistry_id, product.country);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Could not open chat.');
    } finally {
      setChatting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <button
          onClick={goBack}
          className="flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-sky-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to medicines
        </button>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <img src={product.image_url} alt={product.name} className="aspect-[4/3] w-full object-cover" />
          </div>

          <div className="flex flex-col">
            <span className="w-fit rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">{product.category.replace('_', ' ')}</span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{product.name}</h1>
            <p className="mt-3 leading-relaxed text-slate-600">{product.description}</p>

            <div className="mt-5 flex items-end justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">Price</div>
                <div className="text-2xl font-bold text-slate-900">
                  {formatPi(product.price_pi)} <span className="text-base font-medium text-slate-500">Pi</span>
                </div>
              </div>
              <span
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold',
                  outOfStock ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700',
                )}
              >
                {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                onClick={() => addItem(product)}
                disabled={outOfStock || inCart}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-sky-600 px-3 py-2.5 text-sm font-semibold text-sky-700 transition-colors hover:bg-sky-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
              >
                {inCart ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {inCart ? 'In cart' : 'Add to Cart'}
              </button>
              <button
                onClick={() => setCheckoutOpen(true)}
                disabled={outOfStock || paying}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
              >
                {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                Buy Now with Pi
              </button>
            </div>

            {product.chemistry_id && (
              <button
                onClick={handleMessageSeller}
                disabled={chatting}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500 px-3 py-2.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-60"
              >
                <MessageCircle className="h-4 w-4" />
                {chatting ? 'Opening...' : 'Message Pharmacy'}
              </button>
            )}
            {chatError && <p role="alert" className="mt-2 text-sm text-red-600">{chatError}</p>}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section aria-label="Seller card" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Store className="h-5 w-5 text-sky-600" />
              Seller
            </h2>
            <div className="mt-4 flex items-center justify-between gap-2">
              <p className="text-lg font-semibold text-slate-900">{seller.name}</p>
              {seller.isVerified && (
                <span className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  <Check className="h-3.5 w-3.5" />
                  Verified Licensed Pharmacy
                </span>
              )}
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
              <SellerFlag countryCode={seller.countryCode} />
              <span>
                {sellerLocation(seller)}
              </span>
            </p>
            {seller.address && (
              <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" />
                <span>{seller.address}</span>
              </p>
            )}
            <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
              <Star className="h-4 w-4 flex-shrink-0 fill-amber-400 text-amber-400" />
              <span>
                <span className="font-semibold text-slate-900">{seller.rating.toFixed(1)}</span> ({seller.salesCount} sales)
              </span>
            </p>
          </section>

          <section aria-label="Delivery details" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Truck className="h-5 w-5 text-sky-600" />
              Delivery
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-4">
                <dt className="text-slate-500">From</dt>
                <dd className="text-right font-medium text-slate-900">{sellerLocation(seller)}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-slate-500">Delivery to</dt>
                <dd className="text-right font-medium text-slate-900">Your location (chosen at checkout)</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-slate-500">Method</dt>
                <dd className="flex items-center gap-1.5 text-right font-medium text-slate-900">
                  <Truck className="h-4 w-4 text-sky-600" />
                  Courier
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-slate-500">Delivery time</dt>
                <dd className="flex items-center gap-1.5 text-right font-medium text-slate-900">
                  <Clock className="h-4 w-4 text-slate-400" />
                  {deliveryDaysLabel(seller)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-slate-500">Delivery fee</dt>
                <dd className="text-right font-medium text-slate-900">{formatPi(seller.deliveryFeePi)} Pi</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-slate-500">Pickup available</dt>
                <dd className="text-right font-medium text-slate-900">
                  {seller.pickupAvailable ? (
                    <span className="flex items-center gap-1.5">
                      <Store className="h-4 w-4 text-emerald-600" />
                      Yes{seller.address ? ` - ${seller.address}` : ''}
                    </span>
                  ) : (
                    'No'
                  )}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-slate-500">Ships from</dt>
                <dd className="flex items-center gap-1.5 text-right font-medium text-slate-900">
                  <Package className="h-4 w-4 text-slate-400" />
                  {countryName(seller.stockCountryCode)}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <CheckoutFlowModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        products={[product]}
        quantity={1}
        onSuccess={() => setCheckoutOpen(false)}
      />
    </div>
  );
}
