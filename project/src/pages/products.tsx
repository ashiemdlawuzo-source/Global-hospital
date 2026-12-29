import { useCallback, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@/lib/use-query';
import { CountrySelect } from '@/components/country-select';
import { ProductCard } from '@/components/product-card';
import { StateMessage } from '@/components/state-message';
import { CATEGORY_LABELS, type Product, type ProductCategory } from '@/types/marketplace';
import { cn } from '@/lib/utils';

type CategoryFilter = 'all' | ProductCategory;
type LocalMode = 'any' | 'local-first' | 'near-me-only';

const CATEGORY_FILTERS: CategoryFilter[] = ['all', 'medicine', 'medical_kit', 'equipment'];

function filterLabel(filter: CategoryFilter): string {
  return filter === 'all' ? 'All' : CATEGORY_LABELS[filter];
}

const LOCAL_MODES: { value: LocalMode; label: string }[] = [
  { value: 'local-first', label: 'Show local sellers first' },
  { value: 'near-me-only', label: 'Near me only' },
];

function sellerSortKey(product: Product): number {
  return product.seller_country === product.country ? 0 : 1;
}

export function ProductsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [country, setCountry] = useState('');
  const [localMode, setLocalMode] = useState<LocalMode>('any');
  const [buyerCountry, setBuyerCountry] = useState('');

  const loadProducts = useCallback(
    () => supabase.from('products').select('*').order('name'),
    [],
  );
  const { data: products, loading, error, reload } = useQuery<Product>(loadProducts);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = products.filter(
      (product) =>
        (category === 'all' || product.category === category) &&
        (!country || product.country === country) &&
        (!term ||
          product.name.toLowerCase().includes(term) ||
          product.description.toLowerCase().includes(term)),
    );
    if (localMode === 'any' || !buyerCountry) return filtered;
    const local = filtered.filter((p) => (p.seller_country ?? p.country) === buyerCountry);
    if (localMode === 'near-me-only') return local;
    const others = filtered.filter((p) => (p.seller_country ?? p.country) !== buyerCountry);
    others.sort((a, b) => sellerSortKey(a) - sellerSortKey(b));
    return [...local, ...others];
  }, [products, search, category, country, localMode, buyerCountry]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Medicines &amp; Medical Kits</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Browse medicines, medical kits and equipment from pharmacies around the world. Pay with Pi.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_minmax(0,16rem)]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicines and kits"
              aria-label="Search products"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </div>
          <CountrySelect value={country} onChange={setCountry} label="Filter by country" emptyLabel="All countries" />
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <SlidersHorizontal className="h-4 w-4 text-sky-600" />
            Local sellers
          </div>
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            <CountrySelect
              value={buyerCountry}
              onChange={setBuyerCountry}
              label="Your location"
              emptyLabel="Choose your location"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setLocalMode(localMode === 'local-first' ? 'any' : 'local-first')}
                className={cn(
                  'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                  localMode === 'local-first'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
                )}
              >
                Show local sellers first
              </button>
              <button
                onClick={() => setLocalMode(localMode === 'near-me-only' ? 'any' : 'near-me-only')}
                className={cn(
                  'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                  localMode === 'near-me-only'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
                )}
              >
                Near me only
              </button>
            </div>
          </div>
          {localMode !== 'any' && !buyerCountry && (
            <p className="mt-3 text-xs text-amber-700">Choose your location above to sort or filter sellers near you.</p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORY_FILTERS.map((filter) => (
            <button
              key={filter}
              onClick={() => setCategory(filter)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
                category === filter
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
              )}
            >
              {filterLabel(filter)}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {loading && <StateMessage tone="loading" title="Loading products..." />}
          {!loading && error && (
            <StateMessage
              tone="error"
              title="We could not load products"
              description={error}
              onRetry={reload}
            />
          )}
          {!loading && !error && visible.length === 0 && (
            <StateMessage
              tone="empty"
              title="No products match your filters"
              description="Try a different search, category or country."
            />
          )}
          {!loading &&
            !error &&
            visible.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </div>
    </div>
  );
}
