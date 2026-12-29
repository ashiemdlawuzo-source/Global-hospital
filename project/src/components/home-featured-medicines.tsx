import { useCallback } from 'react';
import { Check, MapPin, Plus, Star } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@/lib/use-query';
import { useCart } from '@/lib/use-cart';
import { formatPi } from '@/lib/format';
import { CATEGORY_LABELS, type Product } from '@/types/marketplace';
import { SellerFlag, VerifiedBadge, sellerLocation, sellerOf } from '@/lib/seller';
import { cn } from '@/lib/utils';
import {
  CardRowSkeleton,
  HOME_ROW_ITEM_CLASS,
  HomeCardRow,
  HomeEmptyState,
  HomeImage,
  HomeSection,
} from '@/components/home-section';

interface HomeFeaturedMedicinesProps {
  onNavigate: (page: string) => void;
}

const FEATURED_LIMIT = 8;

export function HomeFeaturedMedicines({ onNavigate }: HomeFeaturedMedicinesProps) {
  const loadProducts = useCallback(
    () =>
      supabase
        .from('products')
        .select('*')
        .gt('stock', 0)
        .order('created_at', { ascending: false })
        .limit(FEATURED_LIMIT),
    [],
  );
  const { data, loading, error, reload } = useQuery<Product>(loadProducts);

  return (
    <HomeSection
      title="Popular Medicines - Pay with Pi 🔥"
      seeAllLabel="See All"
      onSeeAll={() => onNavigate('products')}
    >
      <HomeCardRow>
        {loading ? (
          <CardRowSkeleton count={4} />
        ) : error ? (
          <HomeEmptyState message="We could not load medicines right now." onRetry={reload} />
        ) : data.length === 0 ? (
          <HomeEmptyState message="No medicines are in stock yet. Check back soon." />
        ) : (
          data.map((product) => <MedicineCard key={product.id} product={product} />)
        )}
      </HomeCardRow>
    </HomeSection>
  );
}

function MedicineCard({ product }: { product: Product }) {
  const { items, addItem } = useCart();
  const inCart = items.some((item) => item.productId === product.id);
  const lowStock = product.stock <= 5;
  const seller = sellerOf(product);

  const openDetail = () => {
    window.history.pushState({}, '', `/products/${product.id}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return (
    <article
      className={cn(
        HOME_ROW_ITEM_CLASS,
        'group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg',
      )}
    >
      <button type="button" onClick={openDetail} className="relative block aspect-[4/3] cursor-pointer overflow-hidden bg-slate-100 text-left">
        <HomeImage
          src={product.image_url}
          alt={product.name}
          className="h-full w-full transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm">
          {CATEGORY_LABELS[product.category]}
        </span>
      </button>

      <div className="flex flex-1 flex-col p-5">
        <button type="button" onClick={openDetail} className="text-left">
          <h3 className="line-clamp-2 font-semibold text-slate-900 group-hover:text-sky-700">{product.name}</h3>
        </button>
        <p className={cn('mt-1 text-xs font-medium', lowStock ? 'text-amber-700' : 'text-emerald-700')}>
          {lowStock ? `Only ${product.stock} left` : `${product.stock} in stock`}
        </p>

        <div className="mt-3 rounded-xl bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-slate-900">{seller.name}</span>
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
          <div className="text-xs text-slate-500">Price</div>
          <div className="font-bold text-slate-900">
            {formatPi(product.price_pi)} <span className="text-sm font-medium text-slate-500">Pi</span>
          </div>
          <button
            onClick={() => addItem(product)}
            disabled={inCart}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-default disabled:bg-emerald-600"
          >
            {inCart ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {inCart ? 'In cart' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
