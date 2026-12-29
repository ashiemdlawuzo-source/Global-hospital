import { useCallback, type ReactNode } from 'react';
import { MapPin } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@/lib/use-query';
import { countryName } from '@/lib/countries';
import { ProductCard } from '@/components/product-card';
import { ChemistryCard } from '@/components/chemistry-card';
import { DoctorGrid } from '@/components/doctor-grid';
import { StateMessage } from '@/components/state-message';
import type { Chemistry, Doctor, Product } from '@/types/marketplace';

interface PanelProps {
  country: string;
}

interface Located {
  city: string;
}

function usePanelData<T>(table: string, country: string) {
  const load = useCallback(
    () => supabase.from(table).select('*').eq('country', country).order('name'),
    [table, country],
  );
  return useQuery<T>(load);
}

function groupByCity<T extends Located>(rows: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const city = row.city.trim();
    groups.set(city, [...(groups.get(city) ?? []), row]);
  }
  return [...groups.entries()].sort(([a], [b]) => {
    if (a === '') return 1;
    if (b === '') return -1;
    return a.localeCompare(b);
  });
}

function CityGroups<T extends Located>({ rows, children }: { rows: T[]; children: (group: T[]) => ReactNode }) {
  return (
    <div className="space-y-10">
      {groupByCity(rows).map(([city, group]) => (
        <section key={city || 'unspecified'}>
          <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900">
            <MapPin className="h-5 w-5 text-sky-600" />
            {city || 'Other locations'}
            <span className="text-sm font-medium text-slate-500">({group.length})</span>
          </h3>
          {children(group)}
        </section>
      ))}
    </div>
  );
}

function PanelStatus({
  noun,
  country,
  loading,
  error,
  reload,
}: {
  noun: string;
  country: string;
  loading: boolean;
  error: string | null;
  reload: () => void;
}) {
  if (loading) return <StateMessage tone="loading" title={`Loading ${noun}...`} />;
  if (error) {
    return (
      <StateMessage tone="error" title={`We could not load ${noun}`} description={error} onRetry={reload} />
    );
  }
  return (
    <StateMessage
      tone="empty"
      title={`No ${noun} listed in ${countryName(country)} yet`}
      description="Try another country from the list above."
    />
  );
}

export function CountryMedicines({ country }: PanelProps) {
  const { data, loading, error, reload } = usePanelData<Product>('products', country);
  if (loading || error || data.length === 0) {
    return (
      <div className="grid grid-cols-1">
        <PanelStatus noun="medicines" country={country} loading={loading} error={error} reload={reload} />
      </div>
    );
  }
  return (
    <CityGroups rows={data}>
      {(group) => (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {group.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </CityGroups>
  );
}

export function CountryPharmacies({ country }: PanelProps) {
  const { data, loading, error, reload } = usePanelData<Chemistry>('chemistries', country);
  if (loading || error || data.length === 0) {
    return (
      <div className="grid grid-cols-1">
        <PanelStatus noun="pharmacies" country={country} loading={loading} error={error} reload={reload} />
      </div>
    );
  }
  return (
    <CityGroups rows={data}>
      {(group) => (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {group.map((chemistry) => (
            <ChemistryCard key={chemistry.id} chemistry={chemistry} />
          ))}
        </div>
      )}
    </CityGroups>
  );
}

export function CountryDoctors({ country }: PanelProps) {
  const { data, loading, error, reload } = usePanelData<Doctor>('doctors', country);
  if (loading || error || data.length === 0) {
    return (
      <div className="grid grid-cols-1">
        <PanelStatus noun="doctors" country={country} loading={loading} error={error} reload={reload} />
      </div>
    );
  }
  return <CityGroups rows={data}>{(group) => <DoctorGrid doctors={group} />}</CityGroups>;
}
