'use client';

import { useEffect, useMemo, useState } from 'react';
import { decodeDataset, decodeHistory, decodeJetso } from '@/lib/decode';
import { buildSearchIndex } from '@/lib/search';
import type { Dataset, JetsoItem, PriceHistory } from '@/lib/types';

interface DealsState {
  dataset: Dataset | null;
  history: PriceHistory | null;
  jetso: JetsoItem[];
  loading: boolean;
  error: string | null;
}

export function useDealsData() {
  const [state, setState] = useState<DealsState>({
    dataset: null,
    history: null,
    jetso: [],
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
        setState({ dataset, history: null, jetso: [], loading: false, error: null });

        const [historyRes, jetsoRes] = await Promise.all([
          fetch('/data/derived/history.json'),
          fetch('/data/derived/jetso.json'),
        ]);

        const history = historyRes.ok ? decodeHistory(await historyRes.json()) : null;
        const jetso = jetsoRes.ok ? decodeJetso(await jetsoRes.json()) : [];
        if (!alive) return;
        setState((prev) => ({ ...prev, history, jetso, loading: false }));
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
