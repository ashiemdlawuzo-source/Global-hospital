import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

async function countDoctorAlerts(actorId: string): Promise<number> {
  const { data: owned, error: ownedError } = await supabase
    .from('doctors')
    .select('id')
    .eq('owner_id', actorId);
  if (ownedError) throw new Error(ownedError.message);
  const listingIds = (owned ?? []).map((row) => row.id as string);
  if (listingIds.length === 0) return 0;

  const { data: bookings, error: bookingError } = await supabase.rpc('get_doctor_dashboard_bookings', {
    p_actor_id: actorId,
  });
  if (bookingError) throw new Error(bookingError.message);
  const pendingBookings = Array.isArray(bookings)
    ? (bookings as { status: string }[]).filter((row) => row.status === 'pending').length
    : 0;

  const { data: conversations, error: convError } = await supabase
    .from('conversations')
    .select('id')
    .in('participant_id', listingIds);
  if (convError) throw new Error(convError.message);
  const conversationIds = (conversations ?? []).map((row) => row.id as string);

  let unreadMessages = 0;
  if (conversationIds.length > 0) {
    const { count, error: msgError } = await supabase
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .in('conversation_id', conversationIds)
      .eq('is_read', false)
      .neq('sender_id', actorId);
    if (msgError) throw new Error(msgError.message);
    unreadMessages = count ?? 0;
  }

  return pendingBookings + unreadMessages;
}

export function useDoctorDashboardBadge(actorId: string) {
  const [count, setCount] = useState(0);

  const reload = useCallback(async () => {
    try {
      setCount(await countDoctorAlerts(actorId));
    } catch {
      setCount(0);
    }
  }, [actorId]);

  useEffect(() => {
    reload();
    const interval = setInterval(reload, 30000);
    const channel = supabase
      .channel(`doctor-badge-${actorId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'doctor_bookings' }, reload)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [actorId, reload]);

  return { count, reload };
}
