import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle, Loader2, Building2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { navigateToPage } from '@/lib/navigate';
import { countryName } from '@/lib/countries';
import { CountrySearchSelect } from '@/components/country-search-select';
import { FormField, inputClass } from '@/components/provider-form-fields';
import { cn } from '@/lib/utils';

const DEFAULT_PHOTO = 'https://images.unsplash.com/photo-1587370560942-ad2a04eabb6d';
const DEFAULT_COUNTRY = 'ZW';
const REDIRECT_DELAY_MS = 2000;
const NO_MAP_PIN = /^(i don'?t know|idk)$/i;

interface FormValues {
  name: string;
  phone: string;
  photoUrl: string;
  country: string;
  city: string;
  address: string;
  mapPin: string;
}

type FieldErrors = Partial<Record<keyof FormValues, string>>;

const INITIAL_VALUES: FormValues = {
  name: '',
  phone: '',
  photoUrl: DEFAULT_PHOTO,
  country: DEFAULT_COUNTRY,
  city: '',
  address: '',
  mapPin: '',
};

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.name.trim()) errors.name = 'Enter name e.g. Luveve Pharmacy';
  if (!values.phone.trim()) errors.phone = 'Enter a phone number';
  if (!/^https:\/\/\S+/.test(values.photoUrl.trim())) errors.photoUrl = 'Photo must be https://';
  if (!values.country) errors.country = 'Choose a country';
  if (!values.city.trim()) errors.city = 'Enter the city';
  if (!values.address.trim()) errors.address = 'Enter the full address';
  return errors;
}

function normalizeMapPin(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === '' || NO_MAP_PIN.test(trimmed)) return null;
  return trimmed;
}

export function RegisterPharmacyPage() {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const errors = submitted ? validate(values) : {};

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => navigateToPage('profile'), REDIRECT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [success]);

  const update = (field: keyof FormValues) => (value: string) =>
    setValues((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    setSubmitError(null);
    if (Object.keys(validate(values)).length > 0) return;

    setSaving(true);
    const { error } = await supabase.from('pharmacy_registrations').insert({
      name: values.name.trim(),
      phone: values.phone.trim(),
      photo_url: values.photoUrl.trim(),
      country: values.country,
      city: values.city.trim(),
      full_address: values.address.trim(),
      map_pin: normalizeMapPin(values.mapPin),
      status: 'pending',
      created_at: new Date().toISOString(),
    });
    setSaving(false);

    if (error) {
      setSubmitError('We could not send your application. Please check your connection and try again.');
      return;
    }
    setSuccess(`${values.address.trim()}, ${values.city.trim()}, ${countryName(values.country)}`);
  };

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-xl px-4 py-16">
          <div
            role="status"
            className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center shadow-sm"
          >
            <CheckCircle className="mx-auto h-14 w-14 text-emerald-600" />
            <h1 className="mt-4 text-2xl font-bold text-emerald-900">Application submitted!</h1>
            <p className="mt-2 text-emerald-800">
              Pending approval - we will verify {success}.
            </p>
            <p className="mt-4 text-sm text-emerald-700">Taking you to your profile...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100">
              <Building2 className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Register a pharmacy</h1>
              <p className="text-sm text-slate-600">Fields marked * are required.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <FormField label="Pharmacy name" htmlFor="pharm-name" required>
              <input
                id="pharm-name"
                type="text"
                value={values.name}
                onChange={(e) => update('name')(e.target.value)}
                placeholder="e.g. Luveve Pharmacy"
                maxLength={120}
                aria-invalid={Boolean(errors.name)}
                className={fieldClass(errors.name)}
              />
              <FieldError message={errors.name} />
            </FormField>

            <FormField label="Phone" htmlFor="pharm-phone" required>
              <input
                id="pharm-phone"
                type="tel"
                value={values.phone}
                onChange={(e) => update('phone')(e.target.value)}
                placeholder="e.g. 0026377885428"
                maxLength={30}
                aria-invalid={Boolean(errors.phone)}
                className={fieldClass(errors.phone)}
              />
              <FieldError message={errors.phone} />
            </FormField>

            <FormField
              label="Photo link"
              htmlFor="pharm-photo"
              required
              hint="Must start with https:// - Unsplash works"
            >
              <input
                id="pharm-photo"
                type="url"
                value={values.photoUrl}
                onChange={(e) => update('photoUrl')(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                aria-invalid={Boolean(errors.photoUrl)}
                className={fieldClass(errors.photoUrl)}
              />
              <FieldError message={errors.photoUrl} />
            </FormField>

            <FormField label="Country" htmlFor="pharm-country" required>
              <CountrySearchSelect
                id="pharm-country"
                value={values.country}
                onChange={update('country')}
                invalid={Boolean(errors.country)}
              />
              <FieldError message={errors.country} />
            </FormField>

            <FormField label="City" htmlFor="pharm-city" required>
              <input
                id="pharm-city"
                type="text"
                value={values.city}
                onChange={(e) => update('city')(e.target.value)}
                placeholder="e.g. Bulawayo"
                maxLength={80}
                aria-invalid={Boolean(errors.city)}
                className={fieldClass(errors.city)}
              />
              <FieldError message={errors.city} />
            </FormField>

            <FormField label="Full address" htmlFor="pharm-address" required>
              <textarea
                id="pharm-address"
                value={values.address}
                onChange={(e) => update('address')(e.target.value)}
                placeholder="e.g. Luveve 12"
                rows={2}
                maxLength={300}
                aria-invalid={Boolean(errors.address)}
                className={cn(fieldClass(errors.address), 'resize-y')}
              />
              <FieldError message={errors.address} />
            </FormField>

            <FormField
              label="Map pin"
              htmlFor="pharm-map"
              hint="Google Maps link - OPTIONAL, leave empty if you don't know"
            >
              <input
                id="pharm-map"
                type="text"
                value={values.mapPin}
                onChange={(e) => update('mapPin')(e.target.value)}
                placeholder="Paste a Google Maps link"
                maxLength={500}
                className={inputClass}
              />
            </FormField>

            {submitError && (
              <p role="status" className="flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Submitting...' : 'Submit application'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function fieldClass(error: string | undefined): string {
  return cn(
    inputClass,
    error && 'border-red-400 focus:border-red-400 focus:ring-red-100',
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
      {message}
    </p>
  );
}
