import { ArrowRight, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeroProps {
  onNavigate: (page: string) => void;
}

export function Hero({ onNavigate }: HeroProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-sky-50 via-white to-emerald-50">
      <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))]" />
      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-4 py-1.5 text-sm font-medium text-sky-700">
            Global Hospital
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Find Medicines, Doctors &amp; Pharmacies
            <span className="block text-sky-600">in Any Country - Pay with Pi</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
            Browse medicines and medical kits, book private doctors and locate pharmacies in
            every country you need. Fast, secure and affordable care paid with Pi.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" onClick={() => onNavigate('products')}>
              Browse Medicines
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => onNavigate('doctors')}>
              Find a Doctor
            </Button>
            <Button size="lg" variant="outline" onClick={() => onNavigate('ai-doctor')}>
              <Bot className="mr-2 h-4 w-4 text-emerald-600" />
              Ask AI Doctor Free
            </Button>
            <Button size="lg" variant="outline" onClick={() => onNavigate('services')}>
              View Services
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
