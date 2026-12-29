import { useCallback, useEffect, useState } from 'react';

interface QueryResponse<T> {
  data: T[] | null;
  error: { message: string } | null;
}

interface QueryResult<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useQuery<T>(load: () => PromiseLike<QueryResponse<T>>): QueryResult<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.resolve(load()).then(
      ({ data: rows, error: queryError }) => {
        if (!active) return;
        if (queryError || !rows) {
          setData([]);
          setError(queryError?.message ?? 'No data was returned.');
        } else {
          setData(rows);
        }
        setLoading(false);
      },
      (err: unknown) => {
        if (!active) return;
        setData([]);
        setError(err instanceof Error ? err.message : 'Network error.');
        setLoading(false);
      },
    );

    return () => {
      active = false;
    };
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { data, loading, error, reload };
}
