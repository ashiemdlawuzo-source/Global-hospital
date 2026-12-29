import { useCallback } from 'react';
import { MapPin, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@/lib/use-query';
import { countryName, flagUrl } from '@/lib/countries';
import { cn } from '@/lib/utils';
import {
  CardRowSkeleton,
  HOME_ROW_ITEM_CLASS,
  HomeCardRow,
  HomeEmptyState,
  HomeImage,
  HomeSection,
} from '@/components/home-section';

interface HomePharmaciesProps {
  onNavigate: (page: string) => void;
}

interface PharmacyListing {
  id: string;
  name: string;
  photo_url: string;
  country: string;
  city: string;
  full_address: string;
}

const PHARMACY_LIMIT = 4;

export function HomePharmacies({ onNavigate }: HomePharmaciesProps) {
  const loadPharmacies = useCallback(
    () =>
      supabase
        .from('pharmacy_registrations')
        .select('id, name, photo_url, country, city, full_address')
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
        .limit(PHARMACY_LIMIT),
    [],
  );
  const { data, loading, error, reload } = useQuery<PharmacyListing>(loadPharmacies);

  return (
    <HomeSection
      title="Pharmacies in 195 Countries 🏥"
      seeAllLabel="See All"
      onSeeAll={() => onNavigate('countries')}
    >
      <HomeCardRow>
        {loading ? (
          <CardRowSkeleton count={4} />
        ) : error ? (
          <HomeEmptyState message="We could not load pharmacies right now." onRetry={reload} />
        ) : data.length === 0 ? (
          <HomeEmptyState message="No approved pharmacies yet. Be the first to register." />
        ) : (
          data.map((pharmacy) => <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} />)
        )}
      </HomeCardRow>
    </HomeSection>
  );
}

function PharmacyCard({ pharmacy }: { pharmacy: PharmacyListing }) {
  return (
    <article
      className={cn(
        HOME_ROW_ITEM_CLASS,
        'group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg',
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <HomeImage
          src={pharmacy.photo_url}
          alt={pharmacy.name}
          className="h-full w-full transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
          <ShieldCheck className="h-3.5 w-3.5" />
          Verified
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-semibold text-slate-900">{pharmacy.name}</h3>
        <div className="mt-2 flex items-center gap-2 text-sm text-slate-700">
          <img
            src={flagUrl(pharmacy.country)}
            alt={countryName(pharmacy.country)}
            className="h-4 w-6 rounded-sm object-cover shadow-sm"
          />
          <span>{countryName(pharmacy.country)}</span>
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
          <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" />
          <span>
            {pharmacy.city}, {pharmacy.full_address}
          </span>
        </p>
      </div>
    </article>
  );
}
