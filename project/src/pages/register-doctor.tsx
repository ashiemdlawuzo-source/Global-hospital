import { useState, type FormEvent } from 'react';
import { CheckCircle, Loader2, Stethoscope } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useActorId } from '@/lib/actor';
import { navigateToPage } from '@/lib/navigate';
import {
  FormField,
  LOCATION_REQUIRED_MESSAGE,
  LocationFields,
  inputClass,
  isLocationComplete,
  type LocationValues,
} from '@/components/provider-form-fields';

const EMPTY_LOCATION: LocationValues = { country: '', city: '', address: '', mapLink: '' };

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export function RegisterDoctorPage() {
  const actorId = useActorId();
  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [price, setPrice] = useState('');
  const [photo, setPhoto] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState<LocationValues>(EMPTY_LOCATION);
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowErrors(true);
    setError(null);

    if (!isLocationComplete(location)) {
      setError(LOCATION_REQUIRED_MESSAGE);
      return;
    }
    const priceValue = Number(price);
    if (!name.trim() || !specialty.trim() || !isHttpUrl(photo.trim())) {
      setError('Please fill in name, specialty and a photo link (starting with https://).');
      return;
    }
    if (!Number.isFinite(priceValue) || priceValue < 0 || priceValue > 1000000) {
      setError('Please enter a valid consultation price in Pi.');
      return;
    }

    setSaving(true);
    const { error: insertError } = await supabase.from('doctors').insert({
      name: name.trim(),
      specialty: specialty.trim(),
      image_url: photo.trim(),
      consultation_price_pi: Number(priceValue.toFixed(7)),
      bio: bio.trim(),
      country: location.country,
      city: location.city.trim(),
      address: location.address.trim(),
      location_text: location.mapLink.trim(),
      owner_id: actorId,
    });
    setSaving(false);

    if (insertError) {
      setError(`We could not save your listing: ${insertError.message}`);
      return;
    }
    setSaved(true);
  };

  if (saved) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <CheckCircle className="mx-auto h-14 w-14 text-emerald-500" />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">You are listed as a doctor</h1>
          <p className="mt-2 text-slate-600">Patients in your country can now find you and message you.</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              onClick={() => navigateToPage('doctors')}
              className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
            >
              View doctors
            </button>
            <button
              onClick={() => navigateToPage('messages')}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50"
            >
              Open messages
            </button>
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
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100">
              <Stethoscope className="h-6 w-6 text-sky-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Register as a doctor</h1>
              <p className="text-sm text-slate-600">Fields marked * are required.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <FormField label="Full name" htmlFor="doc-name" required>
              <input
                id="doc-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dr. Jane Doe"
                maxLength={120}
                className={inputClass}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <FormField label="Specialty" htmlFor="doc-specialty" required>
                <input
                  id="doc-specialty"
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="e.g., Cardiology"
                  maxLength={80}
                  className={inputClass}
                />
              </FormField>
              <FormField label="Consultation price (Pi)" htmlFor="doc-price" required>
                <input
                  id="doc-price"
                  type="number"
                  min="0"
                  step="0.00001"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00100"
                  className={inputClass}
                />
              </FormField>
            </div>

            <FormField label="Photo link" htmlFor="doc-photo" required hint="A link to a clear portrait photo (https://...)">
              <input
                id="doc-photo"
                type="url"
                value={photo}
                onChange={(e) => setPhoto(e.target.value)}
                placeholder="https://images.example.com/portrait.jpg"
                className={inputClass}
              />
            </FormField>

            <FormField label="Short bio" htmlFor="doc-bio">
              <textarea
                id="doc-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Experience, languages and areas of care"
                className={inputClass}
              />
            </FormField>

            <LocationFields values={location} onChange={setLocation} showErrors={showErrors} />

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : 'Register as doctor'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
