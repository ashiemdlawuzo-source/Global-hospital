import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { payWithPi, PaymentCancelledError, type PiCheckoutResult } from '@/lib/pi-checkout';
import { errorMessage, formatPi, localDateInputValue } from '@/lib/format';
import { countryName } from '@/lib/countries';
import { navigateToPage } from '@/lib/navigate';
import { getActorId } from '@/lib/actor';
import type { Doctor } from '@/types/marketplace';

const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '13:00',
  '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00',
];

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100';

interface BookingModalProps {
  doctor: Doctor;
  onClose: () => void;
}

export function BookingModal({ doctor, onClose }: BookingModalProps) {
  const [patientName, setPatientName] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [busy, setBusy] = useState<'checking' | 'paying' | 'saving' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const today = localDateInputValue(new Date());

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = patientName.trim();
    if (!name) {
      setError('Please enter the patient name.');
      return;
    }
    if (!date || !time) {
      setError('Please choose a date and time.');
      return;
    }
    const scheduledAt = new Date(`${date}T${time}`);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
      setError('Please choose a time in the future.');
      return;
    }

    setError(null);

    // Check slot availability before requesting payment
    setBusy('checking');
    const { data: available, error: checkError } = await supabase.rpc('is_slot_available', {
      p_doctor_id: doctor.id,
      p_scheduled_at: scheduledAt.toISOString(),
    });
    setBusy(null);

    if (checkError) {
      setError('Could not check slot availability. Please try again.');
      return;
    }
    if (!available) {
      setError('This slot is already taken, please choose another time.');
      return;
    }

    setBusy('paying');

    let payment: PiCheckoutResult;
    try {
      payment = await payWithPi({
        amount: doctor.consultation_price_pi,
        memo: 'Doctor Booking',
        metadata: {
          doctorId: doctor.id,
          doctorName: doctor.name,
          scheduledAt: scheduledAt.toISOString(),
        },
      });
    } catch (err) {
      setBusy(null);
      if (!(err instanceof PaymentCancelledError)) setError(errorMessage(err));
      return;
    }

    setBusy('saving');
    const { error: saveError } = await supabase.from('doctor_bookings').insert({
      doctor_id: doctor.id,
      actor_id: getActorId(),
      patient_name: name,
      scheduled_at: scheduledAt.toISOString(),
      payment_id: payment.paymentId,
      txid: payment.txid,
      amount_pi: doctor.consultation_price_pi,
      status: 'pending',
      escrow_status: 'held',
      expires_at: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
    });
    setBusy(null);

    if (saveError) {
      const isSlotTaken =
        saveError.code === '23505' || /unique constraint/i.test(saveError.message);
      if (isSlotTaken) {
        setError('This slot is already taken, please choose another time.');
      } else {
        setError(
          `Your payment was received (reference ${payment.paymentId}), but we could not save the booking. Please contact globalhospital.pi@gmail.com with this reference.`,
        );
      }
      return;
    }
    onClose();
    navigateToPage('messages');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={busy ? undefined : onClose} />
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <button
          onClick={onClose}
          disabled={busy !== null}
          aria-label="Close booking"
          className="absolute right-4 top-4 rounded-md p-1 text-slate-400 transition-colors hover:text-slate-700 disabled:opacity-40"
        >
          <X className="h-5 w-5" />
        </button>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <h3 className="pr-8 text-xl font-bold text-slate-900">Book with {doctor.name}</h3>
            <p className="mt-1 text-sm text-slate-600">
              {doctor.specialty} | {countryName(doctor.country)}
            </p>
          </div>

          <div>
            <label htmlFor="patient-name" className="mb-1.5 block text-sm font-bold text-slate-900">
              Patient name
            </label>
            <input
              id="patient-name"
              type="text"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              maxLength={120}
              placeholder="Full name"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="booking-date" className="mb-1.5 block text-sm font-bold text-slate-900">
                Date
              </label>
              <input
                id="booking-date"
                type="date"
                min={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="booking-time" className="mb-1.5 block text-sm font-bold text-slate-900">
                Time
              </label>
              <select
                id="booking-time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className={inputClass}
              >
                <option value="">Select time</option>
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-600">Consultation fee</span>
            <span className="font-bold text-slate-900">{formatPi(doctor.consultation_price_pi)} Pi</span>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy !== null}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy === 'checking' ? 'Checking availability...' : busy === 'paying' ? 'Waiting for Pi payment...' : busy === 'saving' ? 'Saving booking...' : `Pay ${formatPi(doctor.consultation_price_pi)} Pi and book`}
          </button>
        </form>
      </div>
    </div>
  );
}
