'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { BasketEntry } from '@/lib/basket';

const STORAGE_KEY = 'hk-today-deals-basket-v1';

function readStorage(): BasketEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is BasketEntry =>
          Boolean(entry) &&
          typeof entry.code === 'string' &&
          Number.isFinite(entry.qty) &&
          entry.qty > 0
      )
      .map((entry) => ({ code: entry.code, qty: Math.min(99, Math.floor(entry.qty)) }));
  } catch {
    return [];
  }
}

export function useBasket() {
  const [entries, setEntries] = useState<BasketEntry[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setEntries(readStorage());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // 私密瀏覽模式寫唔到都照用
    }
  }, [entries, ready]);

  const add = useCallback((code: string, qty = 1) => {
    setEntries((prev) => {
      const existing = prev.find((entry) => entry.code === code);
      if (existing) {
        return prev.map((entry) =>
          entry.code === code ? { ...entry, qty: Math.min(99, entry.qty + qty) } : entry
        );
      }
      return [...prev, { code, qty }];
    });
  }, []);

  const setQty = useCallback((code: string, qty: number) => {
    setEntries((prev) =>
      prev
        .map((entry) =>
          entry.code === code
            ? { ...entry, qty: Math.min(99, Math.max(0, Math.floor(qty))) }
            : entry
        )
        .filter((entry) => entry.qty > 0)
    );
  }, []);

  const remove = useCallback((code: string) => {
    setEntries((prev) => prev.filter((entry) => entry.code !== code));
  }, []);

  const clear = useCallback(() => setEntries([]), []);

  const replace = useCallback((next: BasketEntry[]) => setEntries(next), []);

  const codes = useMemo(() => new Set(entries.map((entry) => entry.code)), [entries]);
  const count = useMemo(() => entries.reduce((sum, entry) => sum + entry.qty, 0), [entries]);

  return { entries, codes, count, ready, add, setQty, remove, clear, replace };
}
