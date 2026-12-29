import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { countryName, flagUrl } from '@/lib/countries';
import { errorMessage, formatChatTime } from '@/lib/format';
import {
  loadMessages,
  markMessagesRead,
  sendMessage,
  type ChatMessage,
  type Conversation,
} from '@/lib/messaging';
import { cn } from '@/lib/utils';

interface ChatWindowProps {
  conversation: Conversation;
  title: string;
  subtitle: string;
  actorId: string;
  onBack: () => void;
}

const MAX_LENGTH = 2000;

export function ChatWindow({ conversation, title, subtitle, actorId, onBack }: ChatWindowProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [otherOnline, setOtherOnline] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    loadMessages(conversation.id)
      .then(async (rows) => {
        if (!active) return;
        setMessages(rows);
        setLoading(false);
        await markMessagesRead(conversation.id, actorId);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(errorMessage(err));
        setLoading(false);
      });

    const channel = supabase.channel(`chat-${conversation.id}`, {
      config: { presence: { key: actorId } },
    });
    channel
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversation.id}` },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
          if (incoming.sender_id !== actorId) {
            markMessagesRead(conversation.id, actorId).catch(() => undefined);
          }
        },
      )
      .on('presence', { event: 'sync' }, () => {
        const keys = Object.keys(channel.presenceState());
        setOtherOnline(keys.some((key) => key !== actorId));
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          channel.track({ online_at: new Date().toISOString() });
        }
      });

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [conversation.id, actorId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    if (text.length > MAX_LENGTH) {
      setSendError(`Messages can be at most ${MAX_LENGTH} characters.`);
      return;
    }
    setSending(true);
    setSendError(null);
    try {
      const saved = await sendMessage(conversation, actorId, text);
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
      setDraft('');
    } catch (err) {
      setSendError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#e5ddd5]">
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-3 py-3 sm:px-4">
        <button
          onClick={onBack}
          aria-label="Back to conversations"
          className="rounded-md p-1.5 text-slate-600 transition-colors hover:bg-slate-100 sm:hidden"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <img
          src={flagUrl(conversation.country)}
          alt={countryName(conversation.country)}
          className="h-5 w-7 flex-shrink-0 rounded-sm object-cover shadow-sm"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{title}</p>
          <p className="flex items-center gap-1.5 truncate text-xs text-slate-600">
            <span
              aria-hidden="true"
              className={cn('h-2 w-2 flex-shrink-0 rounded-full', otherOnline ? 'bg-emerald-500' : 'bg-slate-300')}
            />
            {otherOnline ? 'Online now' : 'Offline'} | {subtitle}
          </p>
        </div>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4 sm:px-6">
        {loading && (
          <div className="flex justify-center py-10 text-slate-600">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        )}
        {!loading && loadError && (
          <p role="alert" className="rounded-lg bg-white/90 px-4 py-3 text-center text-sm text-red-600">
            Messages could not be loaded: {loadError}
          </p>
        )}
        {!loading && !loadError && messages.length === 0 && (
          <p className="rounded-lg bg-white/90 px-4 py-3 text-center text-sm text-slate-600">
            No messages yet. Say hello to start the conversation.
          </p>
        )}
        {messages.map((item) => {
          const mine = item.sender_id === actorId;
          return (
            <div key={item.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[80%] rounded-2xl px-3.5 py-2 shadow-sm sm:max-w-[70%]',
                  mine ? 'rounded-br-sm bg-emerald-500 text-white' : 'rounded-bl-sm bg-white text-slate-900',
                )}
              >
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{item.message}</p>
                <p className={cn('mt-1 text-right text-[11px]', mine ? 'text-emerald-50' : 'text-slate-500')}>
                  {formatChatTime(item.created_at)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSend} className="border-t border-slate-200 bg-white px-3 py-3 sm:px-4">
        {sendError && (
          <p role="alert" className="mb-2 text-sm text-red-600">
            {sendError}
          </p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            rows={1}
            maxLength={MAX_LENGTH}
            placeholder="Type a message"
            aria-label="Message"
            className="max-h-32 min-h-[44px] flex-1 resize-none rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            aria-label="Send message"
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white transition-colors hover:bg-emerald-600 disabled:bg-slate-300 disabled:text-slate-600"
          >
            {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </button>
        </div>
      </form>
    </div>
  );
}
