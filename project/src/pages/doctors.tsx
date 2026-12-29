import { useCallback, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@/lib/use-query';
import { CountrySelect } from '@/components/country-select';
import { DoctorGrid } from '@/components/doctor-grid';
import { navigateToPage } from '@/lib/navigate';
import { StateMessage } from '@/components/state-message';
import type { Doctor } from '@/types/marketplace';

const ALL = '';

export function DoctorsPage() {
  const [country, setCountry] = useState(ALL);
  const [specialty, setSpecialty] = useState(ALL);

  const loadDoctors = useCallback(() => supabase.from('doctors').select('*').order('name'), []);
  const { data: doctors, loading, error, reload } = useQuery<Doctor>(loadDoctors);

  const specialties = useMemo(
    () => Array.from(new Set(doctors.map((doctor) => doctor.specialty))).sort(),
    [doctors],
  );

  const visible = useMemo(
    () =>
      doctors.filter(
        (doctor) =>
          (!country || doctor.country === country) &&
          (!specialty || doctor.specialty === specialty),
      ),
    [doctors, country, specialty],
  );

  const selectClass =
    'w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-sm font-medium text-slate-900 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100';

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Private Doctors</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Book a private consultation with a doctor in your country. Pay the consultation fee with Pi.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CountrySelect value={country} onChange={setCountry} label="Filter by country" emptyLabel="All countries" />
          <select
            aria-label="Filter by specialty"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className={selectClass}
          >
            <option value={ALL}>All specialties</option>
            {specialties.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-8">
          {loading && (
            <div className="grid grid-cols-1">
              <StateMessage tone="loading" title="Loading doctors..." />
            </div>
          )}
          {!loading && error && (
            <div className="grid grid-cols-1">
              <StateMessage tone="error" title="We could not load doctors" description={error} onRetry={reload} />
            </div>
          )}
          {!loading && !error && visible.length === 0 && (
            <div className="grid grid-cols-1">
              <StateMessage
                tone="empty"
                title="No doctors match your filters"
                description="Try a different country or specialty."
              />
              <p className="mt-4 text-center text-sm text-slate-600">
                Need an instant answer?{' '}
                <button
                  onClick={() => navigateToPage('ai-doctor')}
                  className="font-semibold text-emerald-700 underline-offset-2 hover:underline"
                >
                  Try AI Doctor
                </button>
              </p>
            </div>
          )}
          {!loading && !error && visible.length > 0 && <DoctorGrid doctors={visible} />}
        </div>
      </div>
    </div>
  );
}
