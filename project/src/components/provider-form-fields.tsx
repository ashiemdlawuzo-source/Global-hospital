import type { ReactNode } from 'react';
import { CountrySelect } from '@/components/country-select';
import { cn } from '@/lib/utils';

export const LOCATION_REQUIRED_MESSAGE =
  'Country and Location are required. Every doctor/pharmacy must belong to a country and location.';

export const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100';

export interface LocationValues {
  country: string;
  city: string;
  address: string;
  mapLink: string;
}

export function isLocationComplete(values: LocationValues): boolean {
  return values.country !== '' && values.city.trim() !== '' && values.address.trim() !== '';
}

interface FormFieldProps {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}

export function FormField({ label, htmlFor, required, hint, children }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-bold text-slate-900">
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

interface LocationFieldsProps {
  values: LocationValues;
  onChange: (next: LocationValues) => void;
  showErrors: boolean;
}

export function LocationFields({ values, onChange, showErrors }: LocationFieldsProps) {
  const countryMissing = showErrors && values.country === '';
  const cityMissing = showErrors && values.city.trim() === '';
  const addressMissing = showErrors && values.address.trim() === '';

  return (
    <div className="space-y-5 rounded-xl border border-sky-100 bg-sky-50/40 p-4 sm:p-5">
      <div>
        <p className="text-sm font-bold text-slate-900">Location</p>
        <p className="text-xs text-slate-600">Patients find you by country and city.</p>
      </div>

      <FormField label="Country" htmlFor="reg-country" required>
        <CountrySelect
          value={values.country}
          onChange={(country) => onChange({ ...values, country })}
          label="Country"
          emptyLabel="Select a country"
          required
          invalid={countryMissing}
        />
      </FormField>

      <FormField label="City" htmlFor="reg-city" required>
        <input
          id="reg-city"
          type="text"
          value={values.city}
          onChange={(e) => onChange({ ...values, city: e.target.value })}
          placeholder="e.g., Harare"
          maxLength={80}
          aria-invalid={cityMissing}
          className={cn(inputClass, cityMissing && 'border-red-400 focus:border-red-400 focus:ring-red-100')}
        />
      </FormField>

      <FormField label="Full Address / Location" htmlFor="reg-address" required hint="Street, Area, Landmark">
        <textarea
          id="reg-address"
          value={values.address}
          onChange={(e) => onChange({ ...values, address: e.target.value })}
          placeholder="Street, Area, Landmark"
          rows={2}
          maxLength={300}
          aria-invalid={addressMissing}
          className={cn(inputClass, addressMissing && 'border-red-400 focus:border-red-400 focus:ring-red-100')}
        />
      </FormField>

      <FormField label="Map pin" htmlFor="reg-map" hint="Optional. Paste a Google Maps link so patients can find you.">
        <input
          id="reg-map"
          type="url"
          value={values.mapLink}
          onChange={(e) => onChange({ ...values, mapLink: e.target.value })}
          placeholder="Paste Google Maps link"
          className={inputClass}
        />
      </FormField>
    </div>
  );
}
