import { COUNTRIES, flagUrl } from '@/lib/countries';

interface CountrySelectProps {
  value: string;
  onChange: (code: string) => void;
  label: string;
  emptyLabel?: string;
  required?: boolean;
  invalid?: boolean;
}

export function CountrySelect({ value, onChange, label, emptyLabel, required, invalid }: CountrySelectProps) {
  return (
    <div className="relative">
      {value && (
        <img
          src={flagUrl(value)}
          alt=""
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-6 -translate-y-1/2 rounded-sm object-cover shadow-sm"
        />
      )}
      <select
        aria-label={label}
        aria-required={required}
        aria-invalid={invalid}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full appearance-none rounded-lg border bg-white py-2.5 pr-9 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 ${
          invalid
            ? 'border-red-400 focus:border-red-400 focus:ring-red-100'
            : 'border-slate-300 focus:border-sky-400 focus:ring-sky-100'
        } ${value ? 'pl-11' : 'pl-3'}`}
      >
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {COUNTRIES.map((country) => (
          <option key={country.code} value={country.code}>
            {country.name}
          </option>
        ))}
      </select>
    </div>
  );
}
