import { Bot, ArrowRight, Coins, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HomeBannersProps {
  onNavigate: (page: string) => void;
}

export function PiBanner({ onNavigate }: HomeBannersProps) {
  return (
    <section className="bg-slate-50 pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 overflow-hidden rounded-2xl bg-gradient-to-r from-sky-600 via-sky-600 to-blue-700 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
              <Coins className="h-7 w-7 text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-100">Pi Network</p>
              <h2 className="text-xl font-bold sm:text-2xl">Pay with Pi Testnet - Secure & Fast</h2>
              <p className="mt-1 text-sm text-sky-100">Every medicine, doctor and consultation can be paid with Pi.</p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('products')}
            className="inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-sky-700 shadow-sm transition-colors hover:bg-sky-50"
          >
            Shop with Pi
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

export function AiDoctorBanner({ onNavigate }: HomeBannersProps) {
  return (
    <section className="bg-slate-50 pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
              <Bot className="h-7 w-7 text-white" />
            </div>
            <div>
              <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-emerald-100">
                <Sparkles className="h-3.5 w-3.5" />
                Free
              </p>
              <h2 className="text-xl font-bold sm:text-2xl">Ask AI Doctor Free - 24/7 Health Advice</h2>
              <p className="mt-1 text-sm text-emerald-50">Describe your symptoms and get clear guidance in seconds.</p>
            </div>
          </div>
          <Button
            size="lg"
            onClick={() => onNavigate('ai-doctor')}
            className="flex-shrink-0 bg-white text-emerald-700 hover:bg-emerald-50"
          >
            Try Now
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
