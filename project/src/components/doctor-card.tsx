import { useState } from 'react';
import { CalendarClock, MapPin, MessageCircle, Star, Wallet } from 'lucide-react';
import { countryName, flagUrl } from '@/lib/countries';
import { errorMessage, formatPi } from '@/lib/format';
import { getActorId } from '@/lib/actor';
import { openChat } from '@/lib/messaging';
import type { Doctor } from '@/types/marketplace';

interface DoctorCardProps {
  doctor: Doctor;
  onBook: (doctor: Doctor) => void;
}

export function DoctorCard({ doctor, onBook }: DoctorCardProps) {
  const [chatError, setChatError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  const handleChat = async () => {
    setOpening(true);
    setChatError(null);
    try {
      await openChat(getActorId(), 'doctor', doctor.id, doctor.country);
    } catch (err) {
      setChatError(errorMessage(err));
    } finally {
      setOpening(false);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        <img
          src={doctor.image_url}
          alt={doctor.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {!doctor.available && (
          <span className="absolute left-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-white">
            Unavailable
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold text-slate-900">{doctor.name}</h3>
          <img
            src={flagUrl(doctor.country)}
            alt={countryName(doctor.country)}
            title={countryName(doctor.country)}
            className="mt-1 h-4 w-6 flex-shrink-0 rounded-sm object-cover shadow-sm"
          />
        </div>
        <p className="text-sm font-semibold text-sky-700">{doctor.specialty}</p>
        <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-slate-900">{doctor.rating > 0 ? doctor.rating.toFixed(1) : 'New'}</span>
          {doctor.rating > 0 && <span>rating</span>}
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
          <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" />
          <span>
            {doctor.city ? `${doctor.city}, ` : ''}
            {countryName(doctor.country)}
          </span>
        </p>
        <p className="mt-2 line-clamp-2 text-sm text-slate-600">{doctor.bio}</p>

        <div className="mt-auto pt-4">
          <div className="mb-4 flex items-center gap-2 text-sm">
            <Wallet className="h-4 w-4 text-slate-400" />
            <span className="font-bold text-slate-900">{formatPi(doctor.consultation_price_pi)} Pi</span>
            <span className="text-slate-500">per consultation</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onBook(doctor)}
              disabled={!doctor.available}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            >
              <CalendarClock className="h-4 w-4" />
              Book (Pay Pi)
            </button>
            <button
              onClick={handleChat}
              disabled={opening}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500 px-3 py-2.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-60"
            >
              <MessageCircle className="h-4 w-4" />
              {opening ? 'Opening...' : 'Chat'}
            </button>
          </div>
          {chatError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {chatError}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
