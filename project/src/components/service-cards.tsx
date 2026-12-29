import { useState } from 'react';
import { Ambulance, Brain, Baby, HeartPulse, Pill, Microscope, X, Clock, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface ServiceCardsProps {
  onNavigate: (page: string) => void;
}

interface Service {
  icon: LucideIcon;
  title: string;
  description: string;
  fullDescription: string;
  pricePi: number;
  duration: string;
}

const services: Service[] = [
  {
    icon: Ambulance,
    title: 'Emergency Care',
    description: '24/7 ambulance and emergency medical services available worldwide.',
    fullDescription: 'Our Emergency Care service provides round-the-clock ambulance dispatch, triage support, and immediate medical response across all 6 countries. Includes on-site stabilization, transport to the nearest partner hospital, and real-time GPS tracking of the ambulance unit.',
    pricePi: 0.00100,
    duration: '24/7 - Immediate response',
  },
  {
    icon: Brain,
    title: 'Neurology',
    description: 'Comprehensive neurological diagnosis and treatment programs.',
    fullDescription: 'Comprehensive neurology department offering EEG, MRI-guided diagnosis, epilepsy management, stroke rehabilitation, and ongoing treatment plans. Our specialists are available for both in-person and remote video consultations.',
    pricePi: 0.00200,
    duration: '1-2 hours per session',
  },
  {
    icon: Baby,
    title: 'Pediatrics',
    description: 'Specialized healthcare for infants, children, and adolescents.',
    fullDescription: 'Dedicated pediatric care from birth through adolescence. Includes routine check-ups, vaccinations, growth monitoring, nutritional counseling, and acute illness treatment. Child-friendly environment with trained pediatric nurses.',
    pricePi: 0.00080,
    duration: '30-45 minutes per visit',
  },
  {
    icon: HeartPulse,
    title: 'Cardiology',
    description: 'Advanced heart care including diagnostics and surgery.',
    fullDescription: 'Full-spectrum cardiology services: ECG, echocardiography, stress testing, angioplasty, and post-operative cardiac rehabilitation. Our cardiologists are board-certified with access to state-of-the-art catheterization labs.',
    pricePi: 0.00300,
    duration: '1-3 hours depending on procedure',
  },
  {
    icon: Pill,
    title: 'Pharmacy',
    description: 'Online medical store with Pi payment for medications and kits.',
    fullDescription: 'Browse and order from our online medical store. We stock prescription medications, over-the-counter remedies, and specialized medical kits from 6 countries. All payments processed securely via Pi Network.',
    pricePi: 0.00012,
    duration: 'Delivery within 2-5 days',
  },
  {
    icon: Microscope,
    title: 'Diagnostics',
    description: 'State-of-the-art laboratory and imaging diagnostic services.',
    fullDescription: 'Full laboratory and imaging diagnostics: blood panels, urinalysis, X-ray, ultrasound, CT scans, and MRI. Results delivered digitally within 24 hours. All tests performed in certified labs with international quality standards.',
    pricePi: 0.00150,
    duration: 'Results within 24 hours',
  },
];

export function ServiceCards({ onNavigate }: ServiceCardsProps) {
  const [selected, setSelected] = useState<Service | null>(null);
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
    <section className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-slate-900">Our Medical Services</h2>
          <p className="mx-auto mt-4 max-w-2xl text-slate-600">
            Comprehensive healthcare services available across 6 countries, powered by Pi Network payments.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <div
              key={service.title}
              onClick={() => setSelected(service)}
              className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-sky-300 hover:shadow-lg hover:-translate-y-1"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 transition-colors group-hover:bg-sky-100">
                <service.icon className="h-6 w-6 text-emerald-600 transition-colors group-hover:text-sky-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">{service.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{service.description}</p>
              <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                <span className="font-semibold text-sky-600">{service.pricePi.toFixed(5)} Pi</span>
                <span>•</span>
                <span>{service.duration}</span>
              </div>
              <p className="mt-3 text-sm font-semibold text-sky-600 opacity-0 transition-opacity group-hover:opacity-100">
                Click for details →
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <button
            onClick={() => onNavigate('products')}
            className="inline-flex items-center rounded-lg bg-sky-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
          >
            Visit Products
          </button>
        </div>
      </div>

      {/* Service Detail Modal */}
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
                  {selected.pricePi.toFixed(5)} <span className="text-sm font-medium text-slate-500">Pi</span>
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
                <>
                  Book Service
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
