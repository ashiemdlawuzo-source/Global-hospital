import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { loadInbox, type InboxItem } from '@/lib/messaging';
import { errorMessage } from '@/lib/format';

export function useInbox(actorId: string) {
  const [items, setItems] = useState<InboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setItems(await loadInbox(actorId));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [actorId]);

  useEffect(() => {
    reload();
    const channel = supabase
      .channel(`inbox-${actorId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, reload)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [actorId, reload]);

  const totalUnread = items.reduce((sum, item) => sum + item.unread, 0);

  return { items, loading, error, reload, totalUnread };
}
