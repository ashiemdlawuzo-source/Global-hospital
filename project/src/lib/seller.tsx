import { countryName, flagUrl } from '@/lib/countries';
import type { Product } from '@/types/marketplace';

export interface SellerInfo {
  name: string;
  countryCode: string;
  city: string;
  address: string;
  rating: number;
  salesCount: number;
  isVerified: boolean;
  deliveryFeePi: number;
  deliveryDaysMin: number;
  deliveryDaysMax: number;
  pickupAvailable: boolean;
  stockCountryCode: string;
}

export function sellerOf(product: Product): SellerInfo {
  return {
    name: product.seller_name || 'Marketplace Seller',
    countryCode: product.seller_country || product.country,
    city: product.seller_city || product.city,
    address: product.seller_address,
    rating: Number(product.seller_rating) || 0,
    salesCount: product.seller_sales_count || 0,
    isVerified: product.is_verified,
    deliveryFeePi: Number(product.delivery_fee_pi) || 0,
    deliveryDaysMin: product.delivery_days_min,
    deliveryDaysMax: product.delivery_days_max,
    pickupAvailable: product.pickup_available,
    stockCountryCode: product.stock_location_country || product.seller_country || product.country,
  };
}

export function sellerLocation(seller: Pick<SellerInfo, 'city' | 'countryCode'>): string {
  return [seller.city, countryName(seller.countryCode)].filter(Boolean).join(', ');
}

export function SellerFlag({ countryCode, className }: { countryCode: string; className?: string }) {
  return (
    <img
      src={flagUrl(countryCode)}
      alt={countryName(countryCode)}
      title={countryName(countryCode)}
      className={className ?? 'h-4 w-6 flex-shrink-0 rounded-sm object-cover shadow-sm'}
    />
  );
}

export function VerifiedBadge() {
  return (
    <span className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
      <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M10 1.5l2.2 1.6 2.7-.2.9 2.6 2.2 1.6-1 2.6 1 2.6-2.2 1.6-.9 2.6-2.7-.2L10 19.3l-2.2-1.6-2.7.2-.9-2.6L2 13.7l1-2.6-1-2.6 2.2-1.6.9-2.6 2.7.2L10 1.5zm3.7 6.2a.9.9 0 00-1.3-1.2L9.2 9.8 7.6 8.2a.9.9 0 10-1.3 1.3l2.3 2.3c.4.4 1 .4 1.3 0l3.8-4.1z"
          clipRule="evenodd"
        />
      </svg>
      Verified
    </span>
  );
}

export function deliveryDaysLabel(seller: SellerInfo): string {
  return `${seller.deliveryDaysMin}-${seller.deliveryDaysMax} days`;
}

export function isInternational(seller: SellerInfo, buyerCountryCode: string): boolean {
  return Boolean(buyerCountryCode) && buyerCountryCode !== seller.countryCode;
}
