import { useMemo } from 'react';

const STORAGE_KEY = 'global-hospital-actor-id';

export function getActorId(): string {
  const existing = window.localStorage.getItem(STORAGE_KEY);
  if (existing) return existing;
  const id = crypto.randomUUID();
  window.localStorage.setItem(STORAGE_KEY, id);
  return id;
}

export function useActorId(): string {
  return useMemo(getActorId, []);
}
