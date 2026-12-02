'use client';

import { useCallback, useEffect, useState } from 'react';
import { hkToday, refreshCatalog, type CatalogDeal } from '@/lib/dealsCatalog';

export type CatalogStatus = 'loading' | 'live' | 'empty' | 'error';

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

/** build 時產生嘅靜態優惠目錄（同網站一齊部署，冇 API 延遲） */
const CATALOG_URL = '/data/derived/jetso.json';

interface CatalogPayload {
  date?: string;
  updatedAt?: string;
  expiredHidden?: number;
  deals?: CatalogDeal[];
}

/** 喺同一次瀏覽 session 入面記住個結果，切換分頁唔會成日重新拉 */
const CACHE_MS = 5 * 60 * 1000;
let cache: { at: number; state: CatalogState } | null = null;

/** 瀏覽器嘅英文錯誤訊息轉做香港用語 */
function friendlyError(message: string): string {
  if (/abort|timeout/i.test(message)) return '連線逾時';
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(message)) return '連線失敗';
  return message;
}

/** 讀 build 時產生嘅靜態優惠目錄 */
export function useCatalogDeals() {
  const [state, setState] = useState<CatalogState>(() =>
    cache && Date.now() - cache.at < CACHE_MS ? cache.state : INITIAL
  );
  const [attempt, setAttempt] = useState(0);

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
        const res = await fetch(CATALOG_URL, { signal: controller.signal, cache: 'no-store' });
        if (!res.ok) throw new Error(`優惠目錄回應 ${res.status}`);
        const payload = (await res.json()) as CatalogPayload;
        if (!alive) return;

        const rows = Array.isArray(payload.deals) ? payload.deals : [];
        // 目錄係 build 時整好，用今日重新計尚餘日數，順手剔走啱啱過期嘅
        const { deals, expiredCount } = refreshCatalog(rows, hkToday());
        const hidden = typeof payload.expiredHidden === 'number' ? payload.expiredHidden : 0;
        const next: CatalogState = {
          status: deals.length > 0 ? 'live' : 'empty',
          deals,
          expiredCount: expiredCount + hidden,
          updatedAt: payload.updatedAt ?? '',
          error: null,
        };
        cache = { at: Date.now(), state: next };
        setState(next);
      } catch (error) {
        if (!alive) return;
        const message = error instanceof Error ? error.message : '載入失敗';
        setState({ status: 'error', deals: [], expiredCount: 0, updatedAt: '', error: friendlyError(message) });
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
