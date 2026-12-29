import { supabase } from '@/lib/supabase';
import type { Product } from '@/types/marketplace';

export type AiRole = 'user' | 'assistant';

interface AiReplyPayload {
  reply: string;
  suggested_products_keywords: string[];
}

export interface AiReply {
  reply: string;
  keywords: string[];
}

function isAiReplyPayload(value: unknown): value is AiReplyPayload {
  if (typeof value !== 'object' || value === null) return false;
  const body = value as Record<string, unknown>;
  return typeof body.reply === 'string' && Array.isArray(body.suggested_products_keywords);
}

export async function askAiDoctor(
  message: string,
  history: { role: AiRole; content: string }[],
  country: string,
): Promise<AiReply> {
  const { data, error } = await supabase.functions.invoke<unknown>('ai-doctor-chat', {
    body: { message, history: history.slice(-10), country },
  });
  if (error) throw new Error(error.message);
  if (!isAiReplyPayload(data) || data.reply.trim() === '') {
    throw new Error('The AI assistant returned an unexpected answer.');
  }
  const keywords = data.suggested_products_keywords
    .filter((k): k is string => typeof k === 'string')
    .map((k) => k.replace(/[^a-z0-9 -]/gi, '').trim().toLowerCase())
    .filter((k) => k.length > 0)
    .slice(0, 3);
  return { reply: data.reply, keywords };
}

export async function findRecommendedProducts(keywords: string[]): Promise<Product[]> {
  if (keywords.length === 0) return [];
  const filter = keywords.map((k) => `name.ilike.%${k}%`).join(',');
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .or(filter)
    .gt('stock', 0)
    .limit(3);
  if (error) throw new Error(`Load recommended products: ${error.message}`);
  return data ?? [];
}

export async function createAiConversation(actorId: string, country: string): Promise<string> {
  const { data, error } = await supabase
    .from('ai_conversations')
    .insert({ user_id: actorId, country })
    .select('id')
    .single();
  if (error || !data) throw new Error(`Start AI chat: ${error?.message ?? 'no data returned'}`);
  return data.id as string;
}

export async function saveAiMessage(conversationId: string, role: AiRole, content: string): Promise<void> {
  const { error } = await supabase.from('ai_messages').insert({ conversation_id: conversationId, role, content });
  if (error) throw new Error(`Save AI chat message: ${error.message}`);
}
