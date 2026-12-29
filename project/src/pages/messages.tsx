import { useState } from 'react';
import { MessageCircle, Loader2 } from 'lucide-react';
import { useActorId } from '@/lib/actor';
import { useLocation, navigate } from '@/lib/navigate';
import { useInbox } from '@/lib/use-inbox';
import { countryName, flagUrl } from '@/lib/countries';
import { formatChatTime } from '@/lib/format';
import { ChatWindow } from '@/components/chat-window';
import { AiHistoryPanel } from '@/components/ai-history-panel';
import { StateMessage } from '@/components/state-message';
import { cn } from '@/lib/utils';
import type { InboxItem } from '@/lib/messaging';

function InboxRow({ item, active, onOpen }: { item: InboxItem; active: boolean; onOpen: () => void }) {
  const { conversation } = item;
  return (
    <button
      onClick={onOpen}
      className={cn(
        'flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors hover:bg-slate-50',
        active && 'bg-emerald-50',
      )}
    >
      <img
        src={flagUrl(conversation.country)}
        alt={countryName(conversation.country)}
        className="h-10 w-10 flex-shrink-0 rounded-full object-cover shadow-sm ring-1 ring-slate-200"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate font-semibold text-slate-900">{item.title}</p>
          <span className="flex-shrink-0 text-xs text-slate-500">
            {formatChatTime(conversation.last_message_at ?? conversation.created_at)}
          </span>
        </div>
        <p className="truncate text-xs text-slate-500">{item.subtitle}</p>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className={cn('truncate text-sm', item.unread > 0 ? 'font-semibold text-slate-900' : 'text-slate-600')}>
            {conversation.last_message || 'No messages yet'}
          </p>
          {item.unread > 0 && (
            <span className="flex h-5 min-w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-xs font-bold text-white">
              {item.unread}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

export function MessagesPage() {
  const actorId = useActorId();
  const { search } = useLocation();
  const activeId = new URLSearchParams(search).get('conversation');
  const { items, loading, error, reload } = useInbox(actorId);
  const active = items.find((item) => item.conversation.id === activeId) ?? null;
  const [tab, setTab] = useState<'chats' | 'ai'>('chats');

  const openConversation = (id: string) => navigate(`/messages?conversation=${id}`);

  return (
    <div className="mx-auto max-w-6xl sm:px-6 sm:py-8 lg:px-8">
      <div role="tablist" aria-label="Message types" className="mb-3 flex gap-2 px-4 sm:px-0">
        {(
          [
            { id: 'chats', label: 'Doctors & Pharmacies' },
            { id: 'ai', label: 'AI Doctor chats' },
          ] as const
        ).map((option) => (
          <button
            key={option.id}
            role="tab"
            aria-selected={tab === option.id}
            onClick={() => setTab(option.id)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
              tab === option.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {tab === 'ai' ? (
        <AiHistoryPanel actorId={actorId} />
      ) : (
      <div className="flex h-[calc(100dvh-8rem)] overflow-hidden sm:h-[72vh] bg-white sm:h-[72vh] sm:rounded-2xl sm:border sm:border-slate-200 sm:shadow-sm">

        <aside
          className={cn(
            'w-full flex-col border-r border-slate-200 sm:flex sm:w-80 sm:flex-shrink-0',
            activeId ? 'hidden' : 'flex',
          )}
        >
          <div className="border-b border-slate-200 px-4 py-4">
            <h1 className="text-xl font-bold text-slate-900">Messages</h1>
            <p className="text-xs text-slate-500">Chats with doctors and pharmacies</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading && (
              <div className="flex justify-center py-10 text-slate-600">
                <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
              </div>
            )}
            {!loading && error && (
              <div className="p-4">
                <StateMessage tone="error" title="We could not load your chats" description={error} onRetry={reload} />
              </div>
            )}
            {!loading && !error && items.length === 0 && (
              <div className="p-4">
                <StateMessage
                  tone="empty"
                  title="No conversations yet"
                  description="Open a doctor or pharmacy and tap Chat to start a conversation."
                />
              </div>
            )}
            {!loading &&
              !error &&
              items.map((item) => (
                <InboxRow
                  key={item.conversation.id}
                  item={item}
                  active={item.conversation.id === activeId}
                  onOpen={() => openConversation(item.conversation.id)}
                />
              ))}
          </div>
        </aside>

        <section className={cn('min-w-0 flex-1', activeId ? 'flex flex-col' : 'hidden sm:flex sm:flex-col')}>
          {active ? (
            <ChatWindow
              key={active.conversation.id}
              conversation={active.conversation}
              title={active.title}
              subtitle={active.subtitle}
              actorId={actorId}
              onBack={() => navigate('/messages')}
            />
          ) : activeId && loading ? (
            <div className="flex flex-1 items-center justify-center text-slate-600">
              <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center text-slate-500">
              <MessageCircle className="mb-3 h-12 w-12 text-slate-300" />
              <p className="font-semibold text-slate-700">
                {activeId ? 'This conversation is not available' : 'Select a conversation'}
              </p>
              <p className="mt-1 text-sm">Your chats with doctors and pharmacies appear here.</p>
            </div>
          )}
        </section>
      </div>
      )}
    </div>
  );
}
