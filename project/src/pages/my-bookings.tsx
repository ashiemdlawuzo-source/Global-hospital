import { useState } from 'react';
import { CalendarClock, Check, Clock, Copy, Hash, Loader2, MessageCircle, Share2, Stethoscope, Wallet, XCircle } from 'lucide-react';
import { StateMessage } from '@/components/state-message';
import { cancelBooking, fetchMyBookings, type BookingRecord } from '@/lib/my-history';
import { ensureConversation, openChat, sendSystemMessage } from '@/lib/messaging';
import { useActorId } from '@/lib/actor';
import { formatPi } from '@/lib/format';
import { useQuery } from '@/lib/use-query';
import { useCountdown } from '@/lib/use-countdown';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700',
  accepted: 'bg-sky-50 text-sky-700',
  confirmed: 'bg-emerald-50 text-emerald-700',
  completed: 'bg-emerald-50 text-emerald-700',
  declined: 'bg-red-50 text-red-700',
  cancelled: 'bg-red-50 text-red-700',
  expired: 'bg-slate-100 text-slate-600',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending - Waiting for Doctor',
  accepted: 'Accepted by Doctor',
  confirmed: 'Confirmed',
  completed: 'Completed',
  declined: 'Declined by Doctor',
  cancelled: 'Cancelled by Patient',
  expired: 'Expired - No Response',
};

const ESCROW_LABELS: Record<string, string> = {
  held: 'Held in Escrow',
  released: 'Released to Doctor',
  refunded: 'Refunded to Patient',
};

const ESCROW_STYLES: Record<string, string> = {
  held: 'bg-amber-50 text-amber-700',
  released: 'bg-emerald-50 text-emerald-700',
  refunded: 'bg-sky-50 text-sky-700',
};

function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.charAt(0).toUpperCase() + status.slice(1);
}

function useCopyTxid() {
  const [copied, setCopied] = useState(false);
  const copy = async (txid: string) => {
    try {
      await navigator.clipboard.writeText(txid);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard may be unavailable; silently ignore
    }
  };
  return { copied, copy };
}

interface TxidRowProps {
  txid: string;
  copied: boolean;
  onCopy: () => void;
}

function shortTxid(txid: string): string {
  if (txid.length <= 12) return txid;
  return `${txid.slice(0, 5)}...${txid.slice(-4)}`;
}

function TxidRow({ txid, copied, onCopy }: TxidRowProps) {
  const [showFull, setShowFull] = useState(false);
  return (
    <div className="mt-4 flex items-start gap-2 break-all rounded-md bg-slate-100 px-3 py-2 font-mono text-xs text-slate-600">
      <Hash className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
      <button
        type="button"
        onClick={() => setShowFull((prev) => !prev)}
        title={showFull ? 'Tap to shorten' : 'Tap to show full ID'}
        className="flex-1 text-left transition-colors hover:text-slate-900"
      >
        Pi transaction ID: {showFull ? txid : shortTxid(txid)}
      </button>
      <button
        onClick={onCopy}
        className="flex flex-shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 font-sans text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
      >
        {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </div>
  );
}

function shareBookingWhatsApp(booking: BookingRecord) {
  const scheduled = new Date(booking.scheduled_at);
  const dateStr = scheduled.toLocaleDateString(undefined, { dateStyle: 'medium' });
  const timeStr = scheduled.toLocaleTimeString(undefined, { timeStyle: 'short' });
  const lines = [
    '*Pi Hospital - Booking Receipt*',
    `Doctor: ${booking.doctor_name}`,
    `Patient: ${booking.patient_name}`,
    `Date: ${dateStr}`,
    `Time: ${timeStr}`,
    `Paid: ${formatPi(booking.amount_pi)} Pi`,
    `Status: ${statusLabel(booking.status)}`,
    `Escrow: ${ESCROW_LABELS[booking.escrow_status] ?? booking.escrow_status}`,
    booking.txid ? `Pi Transaction ID: ${booking.txid}` : '',
  ].filter(Boolean);
  const text = encodeURIComponent(lines.join('\n'));
  window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
}

interface BookingCardProps {
  booking: BookingRecord;
  onCancelled: () => void;
  actorId: string;
}

function BookingCard({ booking, onCancelled, actorId }: BookingCardProps) {
  const scheduled = new Date(booking.scheduled_at);
  const { copied, copy } = useCopyTxid();
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const canCancel = booking.status === 'pending' || booking.status === 'accepted' || booking.status === 'confirmed';
  const countdown = useCountdown(booking.expires_at);
  const showCountdown = booking.status === 'pending' || booking.status === 'accepted';

  const handleCancel = async () => {
    setCancelling(true);
    setCancelError(null);
    const err = await cancelBooking(booking.id);
    setCancelling(false);
    if (err) {
      setCancelError(err);
      return;
    }
    try {
      const label = `Booking ${scheduled.toLocaleDateString(undefined, { dateStyle: 'medium' })}, ${scheduled.toLocaleTimeString(undefined, { timeStyle: 'short' })}`;
      const conversation = await ensureConversation(
        actorId,
        'doctor',
        booking.doctor_id,
        booking.doctor_country,
        { bookingId: booking.id, label },
      );
      await sendSystemMessage(conversation, actorId, 'Patient has cancelled this booking.');
    } catch {
      // Chat notice is best-effort; cancellation itself already succeeded.
    }
    onCancelled();
  };

  const [messaging, setMessaging] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const handleMessageDoctor = async () => {
    if (!booking.doctor_id) return;
    setMessaging(true);
    setChatError(null);
    try {
      await openChat(actorId, 'doctor', booking.doctor_id, booking.doctor_country, {
        bookingId: booking.id,
        label: `Booking ${scheduled.toLocaleDateString(undefined, { dateStyle: 'medium' })}, ${scheduled.toLocaleTimeString(undefined, { timeStyle: 'short' })}`,
      });
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Could not open chat.');
    } finally {
      setMessaging(false);
    }
  };

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-start gap-2 font-semibold text-slate-900">
            <Stethoscope className="mt-0.5 h-4 w-4 flex-shrink-0 text-sky-600" />
            <span className="break-words whitespace-normal">{booking.doctor_name}</span>
          </h2>
          <p className="mt-1 break-words whitespace-normal text-sm text-slate-600">Patient: {booking.patient_name}</p>
        </div>
        <span
          className={cn(
            'flex-shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold',
            STATUS_STYLES[booking.status] ?? 'bg-slate-100 text-slate-700',
          )}
        >
          {statusLabel(booking.status)}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-slate-400" />
          <div>
            <dt className="text-xs text-slate-500">Date</dt>
            <dd className="font-medium text-slate-900">
              {scheduled.toLocaleDateString(undefined, { dateStyle: 'medium' })}
            </dd>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-slate-400" />
          <div>
            <dt className="text-xs text-slate-500">Time</dt>
            <dd className="font-medium text-slate-900">
              {scheduled.toLocaleTimeString(undefined, { timeStyle: 'short' })}
            </dd>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-slate-400" />
          <div>
            <dt className="text-xs text-slate-500">Paid</dt>
            <dd className="font-medium text-slate-900">{formatPi(booking.amount_pi)} Pi</dd>
          </div>
        </div>
      </dl>

      {showCountdown && (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm">
          <Clock className="h-4 w-4 flex-shrink-0 text-amber-600" />
          <span className="text-amber-800">
            {booking.status === 'pending'
              ? `Time left for doctor to respond: ${countdown}`
              : `Escrow releases to doctor in: ${countdown}`}
          </span>
        </div>
      )}

      <div className="mt-3 flex items-center gap-2 text-sm">
        <span
          className={cn(
            'rounded-full px-2.5 py-1 text-xs font-semibold',
            ESCROW_STYLES[booking.escrow_status] ?? 'bg-slate-100 text-slate-700',
          )}
        >
          {ESCROW_LABELS[booking.escrow_status] ?? booking.escrow_status}
        </span>
      </div>

      {booking.txid && <TxidRow txid={booking.txid} copied={copied} onCopy={() => copy(booking.txid!)} />}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {booking.doctor_id && (
          <button
            onClick={handleMessageDoctor}
            disabled={messaging}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-emerald-600 px-6 py-3.5 text-base font-bold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-60 sm:flex-none"
          >
            <MessageCircle className="h-5 w-5" />
            {messaging ? 'Opening chat...' : 'Message Doctor'}
          </button>
        )}
        <button
          onClick={() => shareBookingWhatsApp(booking)}
          className="flex items-center gap-1.5 rounded-lg border border-emerald-500 px-3 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
        >
          <Share2 className="h-4 w-4" />
          Share Receipt
        </button>
        {canCancel && (
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
          >
            {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
            Cancel Booking
          </button>
        )}
      </div>

      {cancelError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {cancelError}
        </p>
      )}
      {chatError && <p role="alert" className="mt-3 text-sm text-red-600">{chatError}</p>}
    </li>
  );
}

export function MyBookingsPage() {
  const { data: bookings, loading, error, reload } = useQuery(fetchMyBookings);
  const actorId = useActorId();

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Bookings</h1>
          <p className="mt-2 text-sm text-slate-600">
            Doctor consultations you have paid for on this device. Payments are held in escrow until the doctor
            accepts and the 12-hour window passes.
          </p>
        </div>

        {loading ? (
          <StateMessage tone="loading" title="Loading your bookings..." />
        ) : error ? (
          <StateMessage
            tone="error"
            title="We could not load your bookings"
            description={error}
            onRetry={reload}
          />
        ) : bookings.length === 0 ? (
          <StateMessage
            tone="empty"
            title="No bookings yet"
            description="Consultations you book with a doctor will appear here."
          />
        ) : (
          <ul className="space-y-4">
            {bookings.map((booking) => (
              <BookingCard key={booking.id} booking={booking} onCancelled={reload} actorId={actorId} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
