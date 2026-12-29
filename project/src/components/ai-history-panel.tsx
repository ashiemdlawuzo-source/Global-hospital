import { useCallback, useEffect, useState } from 'react';
import { Bot, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@/lib/use-query';
import { AiMarkdown } from '@/components/ai-markdown';
import { StateMessage } from '@/components/state-message';
import { countryName, flagUrl } from '@/lib/countries';
import { formatChatTime } from '@/lib/format';
import { navigateToPage } from '@/lib/navigate';
import { cn } from '@/lib/utils';
import type { AiRole } from '@/lib/ai-doctor';

interface AiConversationRow {
  id: string;
  country: string;
  created_at: string;
}

interface AiMessageRow {
  id: string;
  role: AiRole;
  content: string;
  created_at: string;
}

function AiTranscript({ conversationId }: { conversationId: string }) {
  const [messages, setMessages] = useState<AiMessageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    supabase
      .from('ai_messages')
      .select('id, role, content, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(500)
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError || !data) {
          setMessages([]);
          setError(queryError?.message ?? 'No data was returned.');
        } else {
          setMessages(data as AiMessageRow[]);
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [conversationId, attempt]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-slate-600">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-4">
        <StateMessage
          tone="error"
          title="We could not load this chat"
          description={error}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4">
      {messages.map((item) =>
        item.role === 'user' ? (
          <div key={item.id} className="flex justify-end">
            <div className="max-w-[80%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-sky-600 px-4 py-2.5 text-sm text-white shadow-sm">
              {item.content}
              <p className="mt-1 text-right text-[11px] text-sky-100">{formatChatTime(item.created_at)}</p>
            </div>
          </div>
        ) : (
          <div key={item.id} className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Bot className="h-4 w-4" />
            </div>
            <div className="max-w-[80%] rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-slate-900 shadow-sm">
              <AiMarkdown text={item.content} />
              <p className="mt-2 text-[11px] text-slate-500">{formatChatTime(item.created_at)}</p>
            </div>
          </div>
        ),
      )}
      {messages.length === 0 && (
        <p className="text-center text-sm text-slate-500">This chat has no saved messages.</p>
      )}
    </div>
  );
}

export function AiHistoryPanel({ actorId }: { actorId: string }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const loadConversations = useCallback(
    () =>
      supabase
        .from('ai_conversations')
        .select('id, country, created_at')
        .eq('user_id', actorId)
        .order('created_at', { ascending: false })
        .limit(50),
    [actorId],
  );
  const { data: conversations, loading, error, reload } = useQuery<AiConversationRow>(loadConversations);
  const selected = conversations.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="flex h-[calc(100dvh-8rem)] min-h-[420px] flex-col overflow-hidden bg-white sm:h-[72vh] sm:rounded-2xl sm:border sm:border-slate-200 sm:shadow-sm">
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <aside className={cn('flex flex-col border-b border-slate-200 sm:w-80 sm:flex-shrink-0 sm:border-b-0 sm:border-r', selected ? 'hidden sm:flex' : 'flex flex-1')}>
          <div className="border-b border-slate-200 px-4 py-4">
            <h2 className="text-xl font-bold text-slate-900">AI Doctor chats</h2>
            <p className="text-xs text-slate-500">Your past health information chats</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading && (
              <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              </div>
            )}
            {!loading && error && (
              <div className="p-4">
                <StateMessage tone="error" title="We could not load your AI chats" description={error} onRetry={reload} />
              </div>
            )}
            {!loading && !error && conversations.length === 0 && (
              <div className="p-4">
                <StateMessage
                  tone="empty"
                  title="No AI Doctor chats yet"
                  description="Your health questions with the AI Doctor will be saved here."
                />
              </div>
            )}
            {!loading &&
              !error &&
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  onClick={() => setSelectedId(conversation.id)}
                  className={cn(
                    'flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors hover:bg-slate-50',
                    conversation.id === selectedId && 'bg-emerald-50',
                  )}
                >
                  <img
                    src={flagUrl(conversation.country)}
                    alt={countryName(conversation.country)}
                    className="h-10 w-10 flex-shrink-0 rounded-full object-cover shadow-sm ring-1 ring-slate-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">AI Doctor, {countryName(conversation.country)}</p>
                    <p className="text-xs text-slate-500">{formatChatTime(conversation.created_at)}</p>
                  </div>
                </button>
              ))}
          </div>
        </aside>

        <section className={cn('min-w-0 flex-1 flex-col', selected ? 'flex' : 'hidden sm:flex')}>
          {selected ? (
            <>
              <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
                <button
                  onClick={() => setSelectedId(null)}
                  className="rounded-md px-2 py-1 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 sm:hidden"
                >
                  Back
                </button>
                <img
                  src={flagUrl(selected.country)}
                  alt={countryName(selected.country)}
                  className="h-5 w-7 flex-shrink-0 rounded-sm object-cover shadow-sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">AI Doctor, {countryName(selected.country)}</p>
                  <p className="text-xs text-slate-500">Read-only history</p>
                </div>
                <button
                  onClick={() => navigateToPage('ai-doctor')}
                  className="flex-shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  New chat
                </button>
              </header>
              <AiTranscript key={selected.id} conversationId={selected.id} />
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center text-slate-500">
              <Bot className="mb-3 h-12 w-12 text-emerald-300" />
              <p className="font-semibold text-slate-700">Select a chat to read it</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
