import { useState } from 'react';
import { Building2, Pill, Stethoscope } from 'lucide-react';
import { countryName, flagUrl } from '@/lib/countries';
import { CountrySelect } from '@/components/country-select';
import { CountryMedicines, CountryPharmacies, CountryDoctors } from '@/components/country-panels';
import { cn } from '@/lib/utils';

type Tab = 'medicines' | 'pharmacies' | 'doctors';

const TABS: { id: Tab; label: string; icon: typeof Pill }[] = [
  { id: 'medicines', label: 'Medicines', icon: Pill },
  { id: 'pharmacies', label: 'Pharmacies', icon: Building2 },
  { id: 'doctors', label: 'Doctors', icon: Stethoscope },
];

export function CountriesPage() {
  const [country, setCountry] = useState('ZA');
  const [tab, setTab] = useState<Tab>('medicines');

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-4">
            <img
              src={flagUrl(country)}
              alt={countryName(country)}
              className="h-14 w-20 rounded-lg object-cover shadow-md"
            />
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-sky-700">Browse by country</p>
              <h1 className="text-3xl font-bold text-slate-900">{countryName(country)}</h1>
            </div>
          </div>
          <div className="w-full md:w-72">
            <CountrySelect value={country} onChange={setCountry} label="Choose a country" />
          </div>
        </div>

        <div role="tablist" className="mt-8 flex w-full overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm sm:inline-flex sm:w-auto">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors sm:flex-none',
                  active ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="mt-8">
          {tab === 'medicines' && <CountryMedicines country={country} />}
          {tab === 'pharmacies' && <CountryPharmacies country={country} />}
          {tab === 'doctors' && <CountryDoctors country={country} />}
        </div>
      </div>
    </div>
  );
}
