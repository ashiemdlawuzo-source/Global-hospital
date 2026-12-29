import { useState } from 'react';
import { Shield, Activity, Stethoscope, X, Clock, Wallet, HeartPulse } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  fullDescription: string;
  pricePi: number;
  duration: string;
}

const features: Feature[] = [
  {
    icon: Shield,
    title: 'Secure Payments',
    description: 'Pay with Pi cryptocurrency safely on the Pi Testnet.',
    fullDescription: 'All transactions on Global Hospital Pi are processed through the Pi Network blockchain with end-to-end encryption. Payments are verified on-chain, ensuring transparency and security for every medical kit purchase and service booking. No credit cards or bank details required.',
    pricePi: 0.0,
    duration: 'Instant verification',
  },
  {
    icon: Activity,
    title: '24/7 Monitoring',
    description: 'Round-the-clock health monitoring and emergency response.',
    fullDescription: 'Our 24/7 monitoring service connects you to a dedicated care team that tracks your vital signs in real-time through wearable integration. If anomalies are detected, our emergency response protocol is triggered automatically — dispatching an ambulance or notifying your designated emergency contact.',
    pricePi: 0.00050,
    duration: 'Continuous - 24/7',
  },
  {
    icon: Stethoscope,
    title: 'Expert Care',
    description: 'Connect with certified medical professionals worldwide.',
    fullDescription: 'Book video or in-person consultations with board-certified doctors across 6 countries. Our network includes specialists in cardiology, neurology, pediatrics, and more. Average response time under 15 minutes for urgent consultations. All professionals are verified and credentialed.',
    pricePi: 0.00100,
    duration: '15-60 minutes per session',
  },
];

interface FeatureHighlightsProps {
  onNavigate: (page: string) => void;
}

export function FeatureHighlights({ onNavigate }: FeatureHighlightsProps) {
  const [selected, setSelected] = useState<Feature | null>(null);
  const [booked, setBooked] = useState(false);

  const handleBook = () => {
    setBooked(true);
    setTimeout(() => {
      setBooked(false);
      setSelected(null);
      onNavigate('products');
    }, 2000);
  };

  return (
    <section className="bg-slate-50 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {features.map((feature) => (
            <button
              type="button"
              key={feature.title}
              onClick={() => setSelected(feature)}
              className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-sky-300 hover:shadow-lg"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 transition-colors group-hover:bg-sky-200">
                <feature.icon className="h-6 w-6 text-sky-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">{feature.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{feature.description}</p>
              <p className="mt-3 text-sm font-semibold text-sky-600 opacity-0 transition-opacity group-hover:opacity-100">
                Click for details →
              </p>
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSelected(null)} />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <button
              onClick={() => setSelected(null)}
              className="absolute right-4 top-4 text-slate-400 transition-colors hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-sky-100">
              <selected.icon className="h-7 w-7 text-sky-600" />
            </div>

            <h3 className="text-2xl font-bold text-slate-900">{selected.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{selected.fullDescription}</p>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-slate-50 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Wallet className="h-3.5 w-3.5" />
                  PRICE
                </div>
                <div className="mt-1 text-lg font-bold text-sky-600">
                  {selected.pricePi > 0 ? (
                    <>
                      {selected.pricePi.toFixed(5)} <span className="text-sm font-medium text-slate-500">Pi</span>
                    </>
                  ) : (
                    <span className="text-sm font-medium text-slate-500">Included</span>
                  )}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  DURATION
                </div>
                <div className="mt-1 text-sm font-bold text-slate-900">{selected.duration}</div>
              </div>
            </div>

            <button
              onClick={handleBook}
              disabled={booked}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-sky-700 disabled:bg-emerald-500"
            >
              {booked ? (
                <>
                  <HeartPulse className="h-5 w-5" />
                  Booking confirmed! Redirecting...
                </>
              ) : (
                <>Book Service</>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
