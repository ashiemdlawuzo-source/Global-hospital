import { useEffect, useState } from 'react';
import {
  CalendarClock,
  Check,
  Clock,
  Copy,
  Hash,
  Loader2,
  MessageCircle,
  ShieldCheck,
  Stethoscope,
  User,
  Wallet,
  XCircle,
} from 'lucide-react';
import { StateMessage } from '@/components/state-message';
import {
  acceptBooking,
  declineBooking,
  fetchDoctorDashboardBookings,
  fetchEscrowCronStatus,
  type DoctorDashboardBooking,
  type EscrowCronStatus,
} from '@/lib/my-history';
import { ensureConversation, sendSystemMessage } from '@/lib/messaging';
import { useQuery } from '@/lib/use-query';
import { useCountdown } from '@/lib/use-countdown';
import { useActorId } from '@/lib/actor';
import { markDoctorListingMessagesRead } from '@/lib/messaging';
import { navigate } from '@/lib/navigate';
import { formatPi } from '@/lib/format';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700',
  accepted: 'bg-orange-100 text-orange-800',
  cancelled: 'bg-red-50 text-red-700',
  declined: 'bg-slate-100 text-slate-600',
  expired: 'bg-slate-100 text-slate-600',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending - Waiting for Doctor',
  accepted: 'Accepted - Awaiting Escrow Release',
  cancelled: 'Cancelled by Patient',
  declined: 'Declined',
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

interface DashboardCardProps {
  booking: DoctorDashboardBooking;
  onAction: () => void;
  actorId: string;
}

function DashboardCard({ booking, onAction, actorId }: DashboardCardProps) {
  const scheduled = new Date(booking.scheduled_at);
  const { copied, copy } = useCopyTxid();
  const [actionInProgress, setActionInProgress] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [messaging, setMessaging] = useState(false);
  const countdown = useCountdown(booking.expires_at);
  const isPending = booking.status === 'pending';
  const isCancelledOrSettled = ['cancelled', 'declined', 'expired', 'completed', 'confirmed'].includes(booking.status);

  const openBookingChat = async () => {
    setMessaging(true);
    setActionError(null);
    try {
      const label = `Booking ${scheduled.toLocaleDateString(undefined, { dateStyle: 'medium' })}, ${scheduled.toLocaleTimeString(undefined, { timeStyle: 'short' })}`;
      const conversation = await ensureConversation(
        booking.patient_id,
        'doctor',
        booking.doctor_id,
        booking.doctor_country,
        { bookingId: booking.id, label },
      );
      navigate(`/messages?conversation=${conversation.id}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not open chat.');
    } finally {
      setMessaging(false);
    }
  };

  const handleAccept = async () => {
    setActionInProgress(true);
    setActionError(null);
    const err = await acceptBooking(booking.id);
    if (err) {
      setActionInProgress(false);
      setActionError(err);
      return;
    }
    try {
      const conversation = await ensureConversation(
        booking.patient_id,
        'doctor',
        booking.doctor_id,
        booking.doctor_country,
        {
          bookingId: booking.id,
          label: `Booking ${scheduled.toLocaleDateString(undefined, { dateStyle: 'medium' })}, ${scheduled.toLocaleTimeString(undefined, { timeStyle: 'short' })}`,
        },
      );
      await sendSystemMessage(
        conversation,
        booking.doctor_id,
        `Hello, I have accepted your booking for ${scheduled.toLocaleDateString(undefined, { dateStyle: 'long' })} at ${scheduled.toLocaleTimeString(undefined, { timeStyle: 'short' })}. Please message me here if you have questions.`,
      );
    } catch {
      // Chat notice is best-effort; acceptance itself already succeeded.
    }
    setActionInProgress(false);
    onAction();
  };

  const handleDecline = async () => {
    setActionInProgress(true);
    setActionError(null);
    const err = await declineBooking(booking.id);
    setActionInProgress(false);
    if (err) {
      setActionError(err);
    } else {
      onAction();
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
          <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-600">
            <User className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
            <span className="break-words whitespace-normal">{booking.patient_name}</span>
          </p>
          {booking.status === 'cancelled' && (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              <XCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span className="break-words whitespace-normal">The patient cancelled this booking. The Pi payment was refunded from escrow.</span>
            </p>
          )}
        </div>
        <span className={cn('flex-shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold', STATUS_STYLES[booking.status] ?? 'bg-amber-50 text-amber-700')}>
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
            <dt className="text-xs text-slate-500">Amount</dt>
            <dd className="font-medium text-slate-900">{formatPi(booking.amount_pi)} Pi</dd>
          </div>
        </div>
      </dl>

      {!isCancelledOrSettled && (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm">
          <Clock className="h-4 w-4 flex-shrink-0 text-amber-600" />
          <span className="text-amber-800">
            {isPending
              ? `Time left to accept or decline: ${countdown}`
              : `Escrow releases to you in: ${countdown}`}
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

      {isPending && (
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          onClick={handleAccept}
          disabled={actionInProgress}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-4 text-base font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          {actionInProgress ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
          Accept
        </button>
        <button
          onClick={handleDecline}
          disabled={actionInProgress || !isPending}
          className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-4 text-base font-bold text-white shadow-sm transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          {actionInProgress ? <Loader2 className="h-5 w-5 animate-spin" /> : <XCircle className="h-5 w-5" />}
          Decline
        </button>
      </div>
      )}
      <button
        onClick={openBookingChat}
        disabled={messaging}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-emerald-600 px-6 py-3.5 text-base font-bold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-60"
      >
        <MessageCircle className="h-5 w-5" />
        {messaging ? 'Opening chat...' : 'Message Patient'}
      </button>

      {actionError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {actionError}
        </p>
      )}
    </li>
  );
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

function isDbAdmin(): boolean {
  try {
    return window.localStorage.getItem('pi-admin') === '1';
  } catch {
    return false;
  }
}

function CronStatusBadge() {
  const isAdmin = isDbAdmin();
  const [status, setStatus] = useState<EscrowCronStatus | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    const load = async () => {
      const { data } = await fetchEscrowCronStatus();
      if (active) setStatus(data);
    };
    load();
    const interval = setInterval(load, 60000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
        <ShieldCheck className="h-3.5 w-3.5 flex-shrink-0" />
        Payment held safely in Escrow
      </div>
    );
  }

  if (!status) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
        <Clock className="h-3.5 w-3.5" />
        Escrow cron: checking...
      </div>
    );
  }

  const ranDate = status.last_ran_at ? new Date(status.last_ran_at) : null;
  const ranStr = ranDate
    ? ranDate.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
    : 'Never';

  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg border px-3 py-2 text-xs',
        status.success
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-red-200 bg-red-50 text-red-700',
      )}
    >
      <Clock className="h-3.5 w-3.5 flex-shrink-0" />
      <span>
        Escrow cron last ran: <strong>{ranStr}</strong>
        {status.success && ` — ${status.expired_count} expired, ${status.released_count} released`}
        {!status.success && status.error_message && ` — ${status.error_message}`}
      </span>
    </div>
  );
}

export function DoctorDashboardPage() {
  const { data: bookings, loading, error, reload } = useQuery(fetchDoctorDashboardBookings);
  const actorId = useActorId();

  useEffect(() => {
    if (!actorId) return;
    markDoctorListingMessagesRead(actorId).catch(() => {
      // Badge clearing is best-effort; the dashboard still renders normally.
    });
  }, [actorId]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Doctor Dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">
            Pending booking requests for your practice. Accept or decline within 12 hours — payments are held in
            escrow until then.
          </p>
          <div className="mt-4">
            <CronStatusBadge />
          </div>
        </div>

        {loading ? (
          <StateMessage tone="loading" title="Loading bookings..." />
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
            title="No pending bookings"
            description="When patients book a consultation with you, their requests will appear here for you to accept or decline."
          />
        ) : (
          <ul className="space-y-4">
            {bookings.map((booking) => (
              <DashboardCard key={booking.id} booking={booking} onAction={reload} actorId={actorId} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
