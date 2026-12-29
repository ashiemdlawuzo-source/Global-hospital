import { useState, type FormEvent } from 'react';
import { Bot, Loader2, Send, Zap } from 'lucide-react';
import { AiMarkdown } from '@/components/ai-markdown';
import { askAiDoctor, createAiConversation, findRecommendedProducts, saveAiMessage, type AiRole } from '@/lib/ai-doctor';
import { payWithPi, PaymentCancelledError } from '@/lib/pi-checkout';
import { errorMessage, formatPi } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Product } from '@/types/marketplace';

interface ChatEntry {
  id: string;
  role: AiRole;
  content: string;
  products?: Product[];
}

interface AiChatPanelProps {
  actorId: string;
  country: string;
}

const QUICK_CHIPS = ['Fever', 'Headache', 'Cough', 'Stomach pain', 'I need medicine advice'];
const MAX_LENGTH = 2000;

export function AiChatPanel({ actorId, country }: AiChatPanelProps) {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || thinking) return;
    if (text.length > MAX_LENGTH) {
      setError(`Please keep messages under ${MAX_LENGTH} characters.`);
      return;
    }

    const userEntry: ChatEntry = { id: crypto.randomUUID(), role: 'user', content: text };
    const history = entries.map(({ role, content }) => ({ role, content }));
    setEntries((prev) => [...prev, userEntry]);
    setDraft('');
    setThinking(true);
    setError(null);

    try {
      const activeConversation = conversationId ?? (await createAiConversation(actorId, country));
      if (!conversationId) setConversationId(activeConversation);
      await saveAiMessage(activeConversation, 'user', text);

      const answer = await askAiDoctor(text, history, country);
      const products = await findRecommendedProducts(answer.keywords);
      const assistantEntry: ChatEntry = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: answer.reply,
        products,
      };
      setEntries((prev) => [...prev, assistantEntry]);
      await saveAiMessage(activeConversation, 'assistant', answer.reply);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setThinking(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send(draft);
  };

  return (
    <div className="flex h-[70vh] min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
      <div className="flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:px-5">
        {entries.length === 0 && !thinking && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="relative mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-300/60" />
              <Bot className="relative h-7 w-7 text-emerald-700" />
            </div>
            <p className="font-semibold text-slate-900">How are you feeling today?</p>
            <p className="mt-1 max-w-sm text-sm text-slate-600">
              Describe your symptoms or ask a question about medicine. Tap a quick choice below to start.
            </p>
          </div>
        )}

        {entries.map((entry) =>
          entry.role === 'user' ? (
            <div key={entry.id} className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-sky-600 px-4 py-2.5 text-sm text-white shadow-sm sm:max-w-[75%]">
                {entry.content}
              </div>
            </div>
          ) : (
            <div key={entry.id} className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Bot className="h-4 w-4" />
              </div>
              <div className="max-w-[85%] space-y-4 rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-slate-900 shadow-sm sm:max-w-[75%]">
                <AiMarkdown text={entry.content} />
                {entry.products && entry.products.length > 0 && (
                  <RecommendedProducts products={entry.products} />
                )}
              </div>
            </div>
          ),
        )}

        {thinking && (
          <div className="flex items-center gap-2.5" role="status" aria-label="AI is typing">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Bot className="h-4 w-4 animate-pulse" />
            </div>
            <div className="flex gap-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-sm">
              <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>

      <div className="border-t border-slate-200 bg-white px-3 py-3 sm:px-4">
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => void send(chip)}
              disabled={thinking}
              className="flex-shrink-0 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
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
            placeholder="Describe your symptoms..."
            aria-label="Describe your symptoms"
            className="max-h-32 min-h-[44px] flex-1 resize-none rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100"
          />
          <button
            type="submit"
            disabled={!draft.trim() || thinking}
            className="flex h-11 flex-shrink-0 items-center gap-1.5 rounded-full bg-sky-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:bg-slate-300 disabled:text-slate-600"
          >
            {thinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

function RecommendedProducts({ products }: { products: Product[] }) {
  return (
    <div className="border-t border-slate-100 pt-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Recommended in our store</p>
      <div className="space-y-2">
        {products.map((product) => (
          <RecommendedProductRow key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}

function RecommendedProductRow({ product }: { product: Product }) {
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const buy = async () => {
    setPaying(true);
    setMessage(null);
    try {
      await payWithPi({
        amount: product.price_pi,
        memo: 'Global Hospital Purchase',
        metadata: { productId: product.id, productName: product.name, quantity: 1 },
      });
      setMessage({ tone: 'success', text: `Payment complete. ${product.name} ordered.` });
    } catch (err) {
      if (!(err instanceof PaymentCancelledError)) setMessage({ tone: 'error', text: errorMessage(err) });
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
      <img src={product.image_url} alt={product.name} loading="lazy" className="h-14 w-14 flex-shrink-0 rounded-lg object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{product.name}</p>
        <p className="text-xs font-bold text-slate-900">
          {formatPi(product.price_pi)} <span className="font-medium text-slate-500">Pi</span>
        </p>
        {message && (
          <p role="status" className={cn('mt-1 text-xs font-medium', message.tone === 'success' ? 'text-emerald-700' : 'text-red-600')}>
            {message.text}
          </p>
        )}
      </div>
      <button
        onClick={buy}
        disabled={paying}
        className="flex flex-shrink-0 items-center gap-1 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-60"
      >
        {paying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
        Buy Now
      </button>
    </div>
  );
}
