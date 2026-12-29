import { useCallback } from 'react';
import { CalendarClock, MapPin, Star, Wallet } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@/lib/use-query';
import { countryName, flagUrl } from '@/lib/countries';
import { formatPi } from '@/lib/format';
import type { Doctor } from '@/types/marketplace';
import { cn } from '@/lib/utils';
import {
  CardRowSkeleton,
  HOME_ROW_ITEM_CLASS,
  HomeCardRow,
  HomeEmptyState,
  HomeImage,
  HomeSection,
} from '@/components/home-section';

interface HomeTopDoctorsProps {
  onNavigate: (page: string) => void;
}

type DoctorPreview = Pick<
  Doctor,
  'id' | 'name' | 'specialty' | 'image_url' | 'rating' | 'consultation_price_pi' | 'country' | 'city'
>;

const DOCTOR_LIMIT = 6;

export function HomeTopDoctors({ onNavigate }: HomeTopDoctorsProps) {
  const loadDoctors = useCallback(
    () =>
      supabase
        .from('doctors')
        .select('id, name, specialty, image_url, rating, consultation_price_pi, country, city')
        .eq('available', true)
        .order('rating', { ascending: false })
        .limit(DOCTOR_LIMIT),
    [],
  );
  const { data, loading, error, reload } = useQuery<DoctorPreview>(loadDoctors);

  return (
    <HomeSection
      title="Top Doctors - Available Now 👨‍⚕️"
      seeAllLabel="See All"
      onSeeAll={() => onNavigate('doctors')}
    >
      <HomeCardRow>
        {loading ? (
          <CardRowSkeleton count={4} />
        ) : error ? (
          <HomeEmptyState message="We could not load doctors right now." onRetry={reload} />
        ) : data.length === 0 ? (
          <HomeEmptyState message="No doctors are available right now. Check back soon." />
        ) : (
          data.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} onBook={() => onNavigate('doctors')} />
          ))
        )}
      </HomeCardRow>
    </HomeSection>
  );
}

function DoctorCard({ doctor, onBook }: { doctor: DoctorPreview; onBook: () => void }) {
  const rated = Number(doctor.rating) > 0;

  return (
    <article
      className={cn(
        HOME_ROW_ITEM_CLASS,
        'group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg',
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <HomeImage
          src={doctor.image_url}
          alt={doctor.name}
          className="h-full w-full transition-transform duration-500 group-hover:scale-105"
        />
        <img
          src={flagUrl(doctor.country)}
          alt={countryName(doctor.country)}
          title={countryName(doctor.country)}
          className="absolute right-3 top-3 h-4 w-6 rounded-sm object-cover shadow-sm"
        />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-semibold text-slate-900">{doctor.name}</h3>
        <p className="text-sm font-semibold text-sky-700">{doctor.specialty}</p>
        <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-slate-900">{rated ? Number(doctor.rating).toFixed(1) : 'New'}</span>
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
          <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" />
          <span>
            {doctor.city ? `${doctor.city}, ` : ''}
            {countryName(doctor.country)}
          </span>
        </p>

        <div className="mt-auto pt-4">
          <div className="mb-3 flex items-center gap-2 text-sm">
            <Wallet className="h-4 w-4 text-slate-400" />
            <span className="font-bold text-slate-900">{formatPi(doctor.consultation_price_pi)} Pi</span>
          </div>
          <button
            onClick={onBook}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
          >
            <CalendarClock className="h-4 w-4" />
            Book Now
          </button>
        </div>
      </div>
    </article>
  );
}
