import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { COUNTRIES, countryName, flagUrl } from '@/lib/countries';
import { cn } from '@/lib/utils';

interface CountrySearchSelectProps {
  id: string;
  value: string;
  onChange: (code: string) => void;
  invalid?: boolean;
}

export function CountrySearchSelect({ id, value, onChange, invalid }: CountrySearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return COUNTRIES;
    return COUNTRIES.filter((country) => country.name.toLowerCase().includes(term));
  }, [query]);

  const choose = (code: string) => {
    onChange(code);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={id}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex w-full items-center gap-3 rounded-lg border bg-white px-3 py-2.5 text-left text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2',
          invalid
            ? 'border-red-400 focus:border-red-400 focus:ring-red-100'
            : 'border-slate-300 focus:border-sky-400 focus:ring-sky-100',
        )}
      >
        {value ? (
          <>
            <img src={flagUrl(value)} alt="" className="h-4 w-6 flex-shrink-0 rounded-sm object-cover shadow-sm" />
            <span className="flex-1 truncate font-medium">{countryName(value)}</span>
          </>
        ) : (
          <span className="flex-1 text-slate-400">Select a country</span>
        )}
        <ChevronDown className={cn('h-4 w-4 flex-shrink-0 text-slate-500 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="relative border-b border-slate-100 p-2">
            <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search country..."
              aria-label="Search country"
              className="w-full rounded-lg bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
            />
          </div>
          <ul role="listbox" className="max-h-64 overflow-y-auto py-1">
            {matches.map((country) => (
              <li key={country.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={country.code === value}
                  onClick={() => choose(country.code)}
                  className={cn(
                    'flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-sky-50',
                    country.code === value ? 'bg-sky-50 font-semibold text-sky-800' : 'text-slate-800',
                  )}
                >
                  <img src={flagUrl(country.code)} alt="" className="h-3.5 w-5 flex-shrink-0 rounded-sm object-cover" />
                  {country.name}
                </button>
              </li>
            ))}
            {matches.length === 0 && <li className="px-3 py-3 text-sm text-slate-500">No country matches your search.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
