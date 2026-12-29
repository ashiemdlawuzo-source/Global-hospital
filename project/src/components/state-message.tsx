import { AlertTriangle, Loader2, PackageOpen, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StateMessageProps {
  tone: 'loading' | 'error' | 'empty';
  title: string;
  description?: string;
  onRetry?: () => void;
}

export function StateMessage({ tone, title, description, onRetry }: StateMessageProps) {
  const Icon = tone === 'loading' ? Loader2 : tone === 'error' ? AlertTriangle : PackageOpen;

  return (
    <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <Icon
        className={cn(
          'h-10 w-10 text-slate-400',
          tone === 'loading' && 'animate-spin text-sky-600',
          tone === 'error' && 'text-red-500',
        )}
      />
      <p className="mt-4 text-base font-semibold text-slate-900">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>}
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
