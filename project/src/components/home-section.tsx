import { useState, type ReactNode } from 'react';
import { ArrowRight, Pill, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';

export const HOME_ROW_ITEM_CLASS = 'w-64 shrink-0 snap-start md:w-auto';

interface HomeSectionProps {
  title: string;
  seeAllLabel: string;
  onSeeAll: () => void;
  children: ReactNode;
}

export function HomeSection({ title, seeAllLabel, onSeeAll, children }: HomeSectionProps) {
  return (
    <section className="bg-slate-50 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h2>
          <button
            onClick={onSeeAll}
            className="group inline-flex flex-shrink-0 items-center gap-1 text-sm font-semibold text-sky-700 transition-colors hover:text-sky-900"
          >
            {seeAllLabel}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
        {children}
      </div>
    </section>
  );
}

export function HomeCardRow({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4">
      {children}
    </div>
  );
}

export function CardRowSkeleton({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className={cn(HOME_ROW_ITEM_CLASS, 'animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm')}
        >
          <div className="aspect-[4/3] bg-slate-200" />
          <div className="space-y-3 p-5">
            <div className="h-4 w-3/4 rounded bg-slate-200" />
            <div className="h-3 w-1/2 rounded bg-slate-200" />
            <div className="h-9 w-full rounded-lg bg-slate-200" />
          </div>
        </div>
      ))}
    </>
  );
}

interface HomeEmptyStateProps {
  message: string;
  onRetry?: () => void;
}

export function HomeEmptyState({ message, onRetry }: HomeEmptyStateProps) {
  return (
    <div className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center md:col-span-full">
      <p className="text-sm font-medium text-slate-700">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          Try again
        </button>
      )}
    </div>
  );
}

interface HomeImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
}

export function HomeImage({ src, alt, className }: HomeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn('flex items-center justify-center bg-gradient-to-br from-sky-100 to-emerald-100', className)}
      >
        <Pill className="h-12 w-12 text-sky-500" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}
