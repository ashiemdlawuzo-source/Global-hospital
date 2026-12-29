import { Star, MapPin, Phone } from 'lucide-react';
import { countryName, flagUrl } from '@/lib/countries';
import type { Chemistry } from '@/types/marketplace';

export function ChemistryCard({ chemistry }: { chemistry: Chemistry }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
      <div className="aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          src={chemistry.image_url}
          alt={chemistry.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold text-slate-900">{chemistry.name}</h3>
          <div className="flex flex-shrink-0 items-center gap-1 text-sm font-semibold text-slate-900">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            {chemistry.rating.toFixed(1)}
          </div>
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
          <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" />
          {chemistry.address}, {chemistry.city}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm text-slate-600">
          <span className="flex items-center gap-1.5">
            <Phone className="h-4 w-4 text-slate-400" />
            {chemistry.phone || 'Not listed'}
          </span>
          <span className="flex items-center gap-1.5">
            <img
              src={flagUrl(chemistry.country)}
              alt=""
              className="h-3.5 w-5 rounded-sm object-cover"
            />
            {countryName(chemistry.country)}
          </span>
        </div>
      </div>
    </article>
  );
}
