import { useState } from 'react';
import { Check, Copy, Hash, MessageCircle, Package, Share2, Truck, Wallet } from 'lucide-react';
import { StateMessage } from '@/components/state-message';
import { fetchMyOrders, type OrderRecord } from '@/lib/my-history';
import { formatPi } from '@/lib/format';
import { countryName, flagUrl } from '@/lib/countries';
import { useQuery } from '@/lib/use-query';
import { getActorId } from '@/lib/actor';
import { openChat } from '@/lib/messaging';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  paid: 'bg-sky-50 text-sky-700',
  confirmed: 'bg-sky-50 text-sky-700',
  shipped: 'bg-amber-50 text-amber-800',
  out_for_delivery: 'bg-indigo-50 text-indigo-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
};

const TRACKING_STEPS = ['confirmed', 'shipped', 'out_for_delivery', 'delivered'] as const;

const TRACKING_LABELS: Record<(typeof TRACKING_STEPS)[number], string> = {
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
};

function statusLabel(status: string): string {
  if (status === 'paid') return 'Confirmed';
  return TRACKING_LABELS[status as keyof typeof TRACKING_LABELS] ?? status.charAt(0).toUpperCase() + status.slice(1);
}

function trackingStepIndex(status: string): number {
  if (status === 'paid') return 0;
  const idx = TRACKING_STEPS.indexOf(status as (typeof TRACKING_STEPS)[number]);
  return idx === -1 ? 0 : idx;
}

function shareOrderWhatsApp(order: OrderRecord) {
  const placed = new Date(order.created_at);
  const itemLines = order.items
    .map((item) => `  - ${item.name} x${item.quantity} (${formatPi(item.pricePi)} Pi)`)
    .join('\n');
  const lines = [
    '*Pi Hospital - Order Receipt*',
    `Placed: ${placed.toLocaleDateString(undefined, { dateStyle: 'medium' })}`,
    '',
    'Items:',
    itemLines,
    '',
    `Total: ${formatPi(order.total_pi)} Pi`,
    `Delivery: ${order.delivery_method === 'pickup' ? 'Pickup' : 'Courier'}`,
    `Status: ${statusLabel(order.status)}`,
    order.txid ? `Pi Transaction ID: ${order.txid}` : '',
  ].filter(Boolean);
  const text = encodeURIComponent(lines.join('\n'));
  window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
}

function TrackingBar({ status }: { status: string }) {
  const active = trackingStepIndex(status);
  const cancelled = status === 'cancelled';
  return (
    <ol className="mt-4 flex items-center gap-1" aria-label="Tracking status">
      {TRACKING_STEPS.map((step, index) => {
        const done = !cancelled && index <= active;
        return (
          <li key={step} className="flex flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              <span className={cn('h-1.5 flex-1 rounded-full', index === 0 ? 'bg-transparent' : done ? 'bg-sky-500' : 'bg-slate-200')} />
              <span
                className={cn(
                  'flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                  done ? 'bg-sky-500 text-white' : 'bg-slate-200 text-slate-500',
                )}
              >
                {index + 1}
              </span>
              <span className={cn('h-1.5 flex-1 rounded-full', index === TRACKING_STEPS.length - 1 ? 'bg-transparent' : index < active && !cancelled ? 'bg-sky-500' : 'bg-slate-200')} />
            </div>
            <span className={cn('mt-1 text-center text-[10px] font-semibold', done ? 'text-sky-700' : 'text-slate-400')}>
              {TRACKING_LABELS[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function OrderCard({ order }: { order: OrderRecord }) {
  const placed = new Date(order.created_at);
  const [copied, setCopied] = useState(false);
  const [chatting, setChatting] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const firstItem = order.items[0];
  const sellerName = firstItem?.sellerName ?? null;
  const sellerCountry = firstItem?.sellerCountry ?? null;
  const chemistryId = firstItem?.chemistryId ?? null;

  const handleMessageSeller = async () => {
    if (!chemistryId) return;
    setChatting(true);
    setChatError(null);
    try {
      await openChat(getActorId(), 'pharmacy', chemistryId, sellerCountry ?? '');
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Could not open chat.');
    } finally {
      setChatting(false);
    }
  };

  const copyTxid = async (txid: string) => {
    try {
      await navigator.clipboard.writeText(txid);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard may be unavailable; silently ignore
    }
  };

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">
            Placed {placed.toLocaleDateString(undefined, { dateStyle: 'medium' })} at{' '}
            {placed.toLocaleTimeString(undefined, { timeStyle: 'short' })}
          </p>
          {sellerName && (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <span className="truncate">{sellerName}</span>
              {sellerCountry && (
                <img
                  src={flagUrl(sellerCountry)}
                  alt={countryName(sellerCountry)}
                  title={countryName(sellerCountry)}
                  className="h-3.5 w-5 flex-shrink-0 rounded-sm object-cover shadow-sm"
                />
              )}
            </p>
          )}
          {sellerCountry && (
            <p className="text-xs text-slate-500">Seller country: {countryName(sellerCountry)}</p>
          )}
        </div>
        <span
          className={cn(
            'flex-shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold',
            STATUS_STYLES[order.status] ?? 'bg-slate-100 text-slate-700',
          )}
        >
          {statusLabel(order.status)}
        </span>
      </div>

      <TrackingBar status={order.status} />
      {order.expected_delivery_at && order.status !== 'delivered' && order.status !== 'cancelled' && (
        <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-sky-700">
          <Truck className="h-3.5 w-3.5" />
          Expected delivery: {new Date(order.expected_delivery_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
        </p>
      )}

      <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4">
        {order.items.map((item) => (
          <li key={item.productId} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-slate-900">
              <Package className="h-4 w-4 flex-shrink-0 text-sky-600" />
              <span className="truncate">{item.name}</span>
            </span>
            <span className="flex-shrink-0 text-slate-600">
              x{item.quantity} | {formatPi(item.pricePi)} Pi
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="flex items-center gap-2 text-sm text-slate-600">
          <Wallet className="h-4 w-4 text-slate-400" />
          Total
        </span>
        <span className="font-bold text-slate-900">{formatPi(order.total_pi)} Pi</span>
      </div>

      {order.txid && (
        <div className="mt-4 flex items-start gap-2 break-all rounded-md bg-slate-100 px-3 py-2 font-mono text-xs text-slate-600">
          <Hash className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
          <span className="flex-1">Pi transaction ID: {order.txid}</span>
          <button
            onClick={() => copyTxid(order.txid!)}
            className="flex flex-shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 font-sans text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          onClick={() => shareOrderWhatsApp(order)}
          className="flex items-center gap-1.5 rounded-lg border border-emerald-500 px-3 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
        >
          <Share2 className="h-4 w-4" />
          Share Receipt
        </button>
        {chemistryId && (
          <button
            onClick={handleMessageSeller}
            disabled={chatting}
            className="flex items-center gap-1.5 rounded-lg border border-sky-500 px-3 py-2 text-sm font-semibold text-sky-700 transition-colors hover:bg-sky-50 disabled:opacity-60"
          >
            <MessageCircle className="h-4 w-4" />
            {chatting ? 'Opening...' : 'Message seller'}
          </button>
        )}
      </div>
      {chatError && <p role="alert" className="mt-2 text-sm text-red-600">{chatError}</p>}
    </li>
  );
}

export function MyOrdersPage() {
  const { data: orders, loading, error, reload } = useQuery(fetchMyOrders);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Orders</h1>
          <p className="mt-2 text-sm text-slate-600">Products you have paid for on this device.</p>
        </div>

        {loading ? (
          <StateMessage tone="loading" title="Loading your orders..." />
        ) : error ? (
          <StateMessage tone="error" title="We could not load your orders" description={error} onRetry={reload} />
        ) : orders.length === 0 ? (
          <StateMessage
            tone="empty"
            title="No orders yet"
            description="Products you buy with Pi will appear here."
          />
        ) : (
          <ul className="space-y-4">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
