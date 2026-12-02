'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildCatalog,
  catalogFromJetso,
  fetchRawDeals,
  type CatalogDeal,
} from '@/lib/dealsCatalog';
import type { JetsoItem } from '@/lib/types';

export type CatalogStatus = 'loading' | 'live' | 'fallback' | 'empty';

export interface CatalogState {
  status: CatalogStatus;
  deals: CatalogDeal[];
  expiredCount: number;
  updatedAt: string;
  error: string | null;
}

const INITIAL: CatalogState = {
  status: 'loading',
  deals: [],
  expiredCount: 0,
  updatedAt: '',
  error: null,
};

/** 喺同一次瀏覽 session 入面記住個結果，切換分頁唔會成日重新拉 */
const CACHE_MS = 5 * 60 * 1000;
let cache: { at: number; state: CatalogState } | null = null;

/** 瀏覽器嘅英文錯誤訊息轉做香港用語 */
function friendlyError(message: string): string {
  if (/abort|timeout/i.test(message)) return '連線逾時';
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(message)) return '連線失敗';
  return message;
}

/** 拉 hk-deals 嘅 Supabase 優惠庫；連唔到就退返 Jetso Club RSS */
export function useCatalogDeals(items: JetsoItem[]) {
  const [state, setState] = useState<CatalogState>(() =>
    cache && Date.now() - cache.at < CACHE_MS ? cache.state : INITIAL
  );
  const [attempt, setAttempt] = useState(0);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const reload = useCallback(() => {
    cache = null;
    setState(INITIAL);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (cache && Date.now() - cache.at < CACHE_MS) {
      setState(cache.state);
      return;
    }

    let alive = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    async function load() {
      try {
        const raw = await fetchRawDeals(controller.signal);
        if (!alive) return;

        if (raw.length === 0) throw new Error('優惠庫暫時冇資料');

        const { deals, expiredCount, updatedAt } = buildCatalog(raw);
        const next: CatalogState = {
          status: deals.length > 0 ? 'live' : 'empty',
          deals,
          expiredCount,
          updatedAt,
          error: null,
        };
        cache = { at: Date.now(), state: next };
        setState(next);
      } catch (error) {
        if (!alive) return;
        const message = error instanceof Error ? error.message : '連線失敗';
        const reason = friendlyError(message);
        const fallbackItems = itemsRef.current;
        if (fallbackItems.length > 0) {
          const deals = catalogFromJetso(fallbackItems);
          const next: CatalogState = {
            status: 'fallback',
            deals,
            expiredCount: 0,
            updatedAt: '',
            error: reason,
          };
          cache = { at: Date.now(), state: next };
          setState(next);
        } else {
          setState({ status: 'empty', deals: [], expiredCount: 0, updatedAt: '', error: reason });
        }
      } finally {
        clearTimeout(timer);
      }
    }

    load();
    return () => {
      alive = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);

  return { ...state, loading: state.status === 'loading', reload };
}
