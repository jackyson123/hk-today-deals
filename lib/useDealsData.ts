'use client';

import { useEffect, useMemo, useState } from 'react';
import { decodeDataset, decodeHistory } from '@/lib/decode';
import { buildSearchIndex } from '@/lib/search';
import type { Dataset, PriceHistory } from '@/lib/types';

interface DealsState {
  dataset: Dataset | null;
  history: PriceHistory | null;
  loading: boolean;
  error: string | null;
}

export function useDealsData() {
  const [state, setState] = useState<DealsState>({
    dataset: null,
    history: null,
    loading: true,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;

    async function load() {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const res = await fetch('/data/derived/products.json');
        if (!res.ok) throw new Error(`貨品資料載入失敗（${res.status}）`);
        const dataset = decodeDataset(await res.json());
        if (!alive) return;
        setState({ dataset, history: null, loading: false, error: null });

        // 優惠目錄由 JetsoPanel 自己讀 /data/derived/jetso.json，唔使喺呢度重複拉
        const historyRes = await fetch('/data/derived/history.json');
        const history = historyRes.ok ? decodeHistory(await historyRes.json()) : null;
        if (!alive) return;
        setState((prev) => ({ ...prev, history, loading: false }));
      } catch (error) {
        if (!alive) return;
        setState((prev) => ({
          ...prev,
          loading: false,
          error: error instanceof Error ? error.message : '載入失敗',
        }));
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [attempt]);

  const productMap = useMemo(
    () => new Map((state.dataset?.products || []).map((p) => [p.code, p])),
    [state.dataset]
  );

  const searchIndex = useMemo(
    () => buildSearchIndex(state.dataset?.products || []),
    [state.dataset]
  );

  return { ...state, productMap, searchIndex, reload: () => setAttempt((n) => n + 1) };
}
