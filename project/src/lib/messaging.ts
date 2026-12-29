import { supabase } from '@/lib/supabase';
import { navigate } from '@/lib/navigate';

export type ProviderType = 'doctor' | 'pharmacy';
export type SenderType = 'patient' | ProviderType;

export interface Conversation {
  id: string;
  created_at: string;
  patient_id: string;
  participant_type: ProviderType;
  participant_id: string;
  country: string;
  booking_id: string | null;
  booking_label: string;
  last_message: string;
  last_message_at: string | null;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_type: SenderType;
  message: string;
  created_at: string;
  is_read: boolean;
}

export interface InboxItem {
  conversation: Conversation;
  title: string;
  subtitle: string;
  unread: number;
  isProvider: boolean;
}

interface ProviderRow {
  id: string;
  name: string;
  city: string;
  country: string;
}

interface QueryResult<T> {
  data: T | null;
  error: { message: string } | null;
}

function unwrap<T>(result: QueryResult<T>, action: string): T {
  if (result.error) throw new Error(`${action}: ${result.error.message}`);
  if (result.data === null) throw new Error(`${action}: no data was returned`);
  return result.data;
}

async function fetchProviders(table: 'doctors' | 'chemistries', ids: string[]): Promise<ProviderRow[]> {
  if (ids.length === 0) return [];
  const result = await supabase.from(table).select('id,name,city,country').in('id', ids);
  return unwrap<ProviderRow[]>(result, `Load ${table}`);
}

export async function loadInbox(actorId: string): Promise<InboxItem[]> {
  const [ownedDoctors, ownedPharmacies] = await Promise.all([
    supabase.from('doctors').select('id').eq('owner_id', actorId),
    supabase.from('chemistries').select('id').eq('owner_id', actorId),
  ]);
  const ownedIds = [
    ...unwrap<{ id: string }[]>(ownedDoctors, 'Load your doctor listings'),
    ...unwrap<{ id: string }[]>(ownedPharmacies, 'Load your pharmacy listings'),
  ].map((row) => row.id);

  const patientResult = await supabase.from('conversations').select('*').eq('patient_id', actorId);
  const conversations = new Map<string, Conversation>();
  for (const row of unwrap<Conversation[]>(patientResult, 'Load your conversations')) {
    conversations.set(row.id, row);
  }

  if (ownedIds.length > 0) {
    const providerResult = await supabase.from('conversations').select('*').in('participant_id', ownedIds);
    for (const row of unwrap<Conversation[]>(providerResult, 'Load conversations with patients')) {
      conversations.set(row.id, row);
    }
  }

  const list = [...conversations.values()].sort((a, b) =>
    (b.last_message_at ?? b.created_at).localeCompare(a.last_message_at ?? a.created_at),
  );
  if (list.length === 0) return [];

  const [doctors, pharmacies] = await Promise.all([
    fetchProviders(
      'doctors',
      list.filter((c) => c.participant_type === 'doctor').map((c) => c.participant_id),
    ),
    fetchProviders(
      'chemistries',
      list.filter((c) => c.participant_type === 'pharmacy').map((c) => c.participant_id),
    ),
  ]);
  const providers = new Map([...doctors, ...pharmacies].map((row) => [row.id, row]));

  const unreadResult = await supabase
    .from('messages')
    .select('conversation_id')
    .in('conversation_id', list.map((c) => c.id))
    .eq('is_read', false)
    .neq('sender_id', actorId);
  const unreadRows = unwrap<{ conversation_id: string }[]>(unreadResult, 'Load unread messages');
  const unreadByConversation = new Map<string, number>();
  for (const row of unreadRows) {
    unreadByConversation.set(row.conversation_id, (unreadByConversation.get(row.conversation_id) ?? 0) + 1);
  }

  return list.map((conversation) => {
    const provider = providers.get(conversation.participant_id);
    const isProvider = conversation.patient_id !== actorId;
    const providerLabel = provider ? `${provider.name}, ${provider.city}` : 'Unavailable listing';
    const subtitle = conversation.booking_label
      ? `${conversation.booking_label}${provider ? ` | ${provider.name}` : ''}`
      : isProvider
        ? `Your ${conversation.participant_type} listing`
        : (providerLabel);
    return {
      conversation,
      title: isProvider ? `Patient ${conversation.patient_id.slice(0, 6)}` : (provider?.name ?? 'Unavailable listing'),
      subtitle,
      unread: unreadByConversation.get(conversation.id) ?? 0,
      isProvider,
    };
  });
}

export async function openChat(
  actorId: string,
  providerType: ProviderType,
  providerId: string,
  country: string,
  booking?: { bookingId: string; label: string },
): Promise<void> {
  const base = supabase
    .from('conversations')
    .select('id')
    .eq('patient_id', actorId)
    .eq('participant_type', providerType)
    .eq('participant_id', providerId);
  const existingResult = await (booking
    ? base.eq('booking_id', booking.bookingId)
    : base.filter('booking_id', 'is', null)
  ).maybeSingle();
  if (existingResult.error) throw new Error(`Open chat: ${existingResult.error.message}`);

  let conversationId = existingResult.data?.id;
  if (!conversationId) {
    const insertResult = await supabase
      .from('conversations')
      .insert({
        patient_id: actorId,
        participant_type: providerType,
        participant_id: providerId,
        country,
        booking_id: booking?.bookingId ?? null,
        booking_label: booking?.label ?? '',
      })
      .select('id')
      .single();
    conversationId = unwrap<{ id: string }>(insertResult, 'Start chat').id;
  }
  navigate(`/messages?conversation=${conversationId}`);
}

export async function ensureConversation(
  actorId: string,
  providerType: ProviderType,
  providerId: string,
  country: string,
  booking?: { bookingId: string; label: string },
): Promise<Conversation> {
  const base = supabase
    .from('conversations')
    .select('*')
    .eq('patient_id', actorId)
    .eq('participant_type', providerType)
    .eq('participant_id', providerId);
  const existingResult = await (booking
    ? base.eq('booking_id', booking.bookingId)
    : base.filter('booking_id', 'is', null)
  ).maybeSingle();
  if (existingResult.error) throw new Error(`Open chat: ${existingResult.error.message}`);
  if (existingResult.data) return existingResult.data as Conversation;

  const insertResult = await supabase
    .from('conversations')
    .insert({
      patient_id: actorId,
      participant_type: providerType,
      participant_id: providerId,
      country,
      booking_id: booking?.bookingId ?? null,
      booking_label: booking?.label ?? '',
    })
    .select('*')
    .single();
  return unwrap<Conversation>(insertResult, 'Start chat');
}

export async function sendSystemMessage(
  conversation: Conversation,
  senderId: string,
  text: string,
): Promise<void> {
  const senderType: SenderType = senderId === conversation.patient_id ? 'patient' : conversation.participant_type;
  const insertResult = await supabase
    .from('messages')
    .insert({ conversation_id: conversation.id, sender_id: senderId, sender_type: senderType, message: text })
    .select('id')
    .single();
  unwrap<{ id: string }>(insertResult, 'Send message');

  const previewResult = await supabase
    .from('conversations')
    .update({ last_message: text.slice(0, 140), last_message_at: new Date().toISOString() })
    .eq('id', conversation.id);
  if (previewResult.error) throw new Error(`Update conversation: ${previewResult.error.message}`);
}

export async function loadMessages(conversationId: string): Promise<ChatMessage[]> {
  const result = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(500);
  return unwrap<ChatMessage[]>(result, 'Load messages');
}

export async function sendMessage(
  conversation: Conversation,
  actorId: string,
  text: string,
): Promise<ChatMessage> {
  const message = text.trim();
  const senderType: SenderType = actorId === conversation.patient_id ? 'patient' : conversation.participant_type;
  const insertResult = await supabase
    .from('messages')
    .insert({ conversation_id: conversation.id, sender_id: actorId, sender_type: senderType, message })
    .select('*')
    .single();
  const saved = unwrap<ChatMessage>(insertResult, 'Send message');

  const previewResult = await supabase
    .from('conversations')
    .update({ last_message: message.slice(0, 140), last_message_at: saved.created_at })
    .eq('id', conversation.id);
  if (previewResult.error) throw new Error(`Update conversation: ${previewResult.error.message}`);

  return saved;
}

export async function markMessagesRead(conversationId: string, actorId: string): Promise<void> {
  const result = await supabase
    .from('messages')
    .update({ is_read: true })
    .eq('conversation_id', conversationId)
    .eq('is_read', false)
    .neq('sender_id', actorId);
  if (result.error) throw new Error(`Mark messages read: ${result.error.message}`);
}

export async function markDoctorListingMessagesRead(actorId: string): Promise<void> {
  const ownedResult = await supabase.from('doctors').select('id').eq('owner_id', actorId);
  const listingIds = unwrap<{ id: string }[]>(ownedResult, 'Load your doctor listings').map((row) => row.id);
  if (listingIds.length === 0) return;

  const convResult = await supabase.from('conversations').select('id').in('participant_id', listingIds);
  const conversationIds = unwrap<{ id: string }[]>(convResult, 'Load your conversations').map((row) => row.id);
  if (conversationIds.length === 0) return;

  const result = await supabase
    .from('messages')
    .update({ is_read: true })
    .in('conversation_id', conversationIds)
    .eq('is_read', false)
    .neq('sender_id', actorId);
  if (result.error) throw new Error(`Mark messages read: ${result.error.message}`);
}
