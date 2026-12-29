import { useEffect, useState } from 'react';
import { MapPin, Store, Truck } from 'lucide-react';
import { CountrySelect } from '@/components/country-select';
import { countryName } from '@/lib/countries';
import { formatPi } from '@/lib/format';
import { cn } from '@/lib/utils';
import { DELIVERY_METHOD_LABELS, type DeliveryDetails, type DeliveryMethod } from '@/types/marketplace';

export interface DeliveryOption {
  method: DeliveryMethod;
  feePi: number;
  etaLabel: string;
  available: boolean;
}

export function deliveryOptionsFor(seller: {
  deliveryFeePi: number;
  deliveryDaysMin: number;
  deliveryDaysMax: number;
  pickupAvailable: boolean;
  international: boolean;
}): DeliveryOption[] {
  const international = seller.international;
  const min = seller.deliveryDaysMin + (international ? 7 : 0);
  const max = seller.deliveryDaysMax + (international ? 7 : 0);
  return [
    {
      method: 'courier',
      feePi: seller.deliveryFeePi,
      etaLabel: international ? `${min}-${max} days` : `${seller.deliveryDaysMin}-${seller.deliveryDaysMax} days`,
      available: true,
    },
    {
      method: 'pickup',
      feePi: 0,
      etaLabel: 'Ready in 24h',
      available: seller.pickupAvailable,
    },
  ];
}

interface DeliveryCheckoutFormProps {
  options: DeliveryOption[];
  value: DeliveryDetails | null;
  onChange: (details: DeliveryDetails) => void;
}

export function DeliveryCheckoutForm({ options, value, onChange }: DeliveryCheckoutFormProps) {
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [countryCode, setCountryCode] = useState(value?.countryCode ?? '');
  const [method, setMethod] = useState<DeliveryMethod>(value?.method ?? 'courier');

  const methodAvailable = options.some((option) => option.method === method && option.available);
  const effectiveMethod: DeliveryMethod = methodAvailable ? method : 'courier';
  const addressReady = effectiveMethod === 'pickup' || (street.trim() !== '' && city.trim() !== '' && postalCode.trim() !== '');

  useEffect(() => {
    if (!countryCode || !methodAvailable || !addressReady) return;
    onChange({
      address:
        effectiveMethod === 'pickup'
          ? 'Pickup at seller address'
          : [street.trim(), city.trim(), postalCode.trim(), countryName(countryCode)].filter(Boolean).join(', '),
      countryCode,
      method: effectiveMethod,
    });
  }, [countryCode, methodAvailable, addressReady, effectiveMethod, street, city, postalCode, onChange]);

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-bold text-slate-900">Delivery country</label>
        <CountrySelect value={countryCode} onChange={setCountryCode} label="Delivery country" emptyLabel="Choose your country" />
      </div>

      {effectiveMethod === 'courier' && (
        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-900">Street and number</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="123 Main Street"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-900">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Cape Town"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-900">Postal code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="8001"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
        </div>
      )}

      <div>
        <span className="mb-1.5 block text-sm font-bold text-slate-900">Delivery method</span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {options.map((option) => (
            <button
              key={option.method}
              type="button"
              disabled={!option.available}
              onClick={() => setMethod(option.method)}
              className={cn(
                'rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                effectiveMethod === option.method ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-100' : 'border-slate-200 bg-white hover:bg-slate-50',
              )}
            >
              <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
                {option.method === 'courier' ? <Truck className="h-4 w-4 text-sky-600" /> : <Store className="h-4 w-4 text-emerald-600" />}
                {DELIVERY_METHOD_LABELS[option.method]}
              </span>
              <span className="mt-1 block text-xs text-slate-600">{option.etaLabel}</span>
              <span className="mt-1 block text-xs font-semibold text-slate-900">
                {option.feePi === 0 ? 'Free' : `${formatPi(option.feePi)} Pi`}
              </span>
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Delivering to: <span className="font-semibold text-slate-700">{countryCode ? countryName(countryCode) : 'your country'}</span>
      </p>
    </div>
  );
}
