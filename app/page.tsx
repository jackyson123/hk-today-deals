'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BasketDrawer } from '@/components/BasketDrawer';
import { CompareView } from '@/components/CompareView';
import { DropBoard } from '@/components/DropBoard';
import { HeroSavings } from '@/components/HeroSavings';
import { JetsoPanel } from '@/components/JetsoPanel';
import { MobileTabBar } from '@/components/MobileTabBar';
import { SpreadBoard } from '@/components/SpreadBoard';
import { TopNav } from '@/components/TopNav';
import { buildDemoBasket, summarizeBasket } from '@/lib/basket';
import { formatDateLabel, formatUpdatedTime } from '@/lib/format';
import { TABS, type TabKey } from '@/lib/tabs';
import type { Product } from '@/lib/types';
import { useBasket } from '@/lib/useBasket';
import { useDealsData } from '@/lib/useDealsData';

export default function Page() {
  const { dataset, history, jetso, loading, error, productMap, searchIndex, reload } = useDealsData();
  const { entries, count, add, setQty, remove, clear, replace } = useBasket();
  const [tab, setTab] = useState<TabKey>('compare');
  const [basketOpen, setBasketOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const summary = useMemo(
    () => summarizeBasket(entries, productMap, dataset?.stores ?? []),
    [entries, productMap, dataset]
  );

  const qtyByCode = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of entries) map.set(entry.code, entry.qty);
    return map;
  }, [entries]);

  // 貨品可能因為資料更新而下架，清走購物籃入面唔再存在嘅代碼
  useEffect(() => {
    if (!dataset) return;
    const stale = entries.filter((entry) => !productMap.has(entry.code));
    if (stale.length > 0) stale.forEach((entry) => remove(entry.code));
  }, [dataset, productMap, entries, remove]);

  const notify = useCallback((message: string) => {
    setToast({ id: Date.now(), message });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const handleAdd = useCallback(
    (product: Product) => {
      add(product.code);
      notify(`已加入「${product.name}」`);
    },
    [add, notify]
  );

  const handleDemo = useCallback(() => {
    if (!dataset) return;
    const demo = buildDemoBasket(dataset.products);
    if (demo.length === 0) return;
    replace(demo);
    setBasketOpen(true);
  }, [dataset, replace]);

  const handleShare = useCallback(async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const payload = {
      title: '香港今日著數 · 超市格價',
      text: '9 間超市即日價格 + 智能購物籃，睇下邊度買最抵',
      url,
    };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(payload);
        return;
      } catch {
        // 用戶取消，改用複製
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      notify('已複製連結');
    } catch {
      notify(url);
    }
  }, [notify]);

  const dateLabel = dataset ? formatDateLabel(dataset.date) : '今日';
  const updatedTime = dataset ? formatUpdatedTime(dataset.updatedAtHKT || '') : '';

  return (
    <div className="min-h-screen pb-24 md:pb-6">
      <TopNav
        tab={tab}
        onTab={setTab}
        dateLabel={dateLabel}
        updatedTime={updatedTime}
        basketCount={count}
        onOpenBasket={() => setBasketOpen(true)}
        onShare={handleShare}
      />

      <main className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <HeroSavings
          savingsCents={summary.savingsCents}
          itemCount={summary.itemCount}
          unitCount={summary.unitCount}
          storesUsed={summary.storesUsed}
          bestSingleStore={summary.bestSingle?.store ?? null}
          productCount={dataset?.products.length ?? 0}
          storeCount={dataset?.stores.length ?? 0}
          historyDays={history?.dates.length ?? 0}
          onOpenBasket={() => setBasketOpen(true)}
          onDemoBasket={handleDemo}
          onStartComparing={() => {
            setTab('compare');
            document.getElementById('compare-anchor')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <div id="compare-anchor" />

        {dataset && (
          <p className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-muted sm:hidden">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-forest-500" />
            {dateLabel}
            {updatedTime ? ` · ${updatedTime} 更新` : ''}
            <span className="text-line">|</span>
            {dataset.products.length.toLocaleString('en-HK')} 件貨品 · {dataset.stores.length} 間超市
          </p>
        )}

        {error && !dataset ? (
          <div className="mt-6 rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-card">
            <p className="text-[15px] font-semibold text-ink">資料暫時載入唔到</p>
            <p className="mt-1 text-[12.5px] text-muted">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 rounded-full bg-forest-700 px-5 py-2 text-[12.5px] font-semibold text-white hover:bg-forest-800"
            >
              再試一次
            </button>
          </div>
        ) : !dataset ? (
          <LoadingSkeleton />
        ) : (
          <div className="mt-6 md:mt-8">
            {tab === 'compare' && (
              <CompareView
                dataset={dataset}
                history={history}
                searchIndex={searchIndex}
                qtyByCode={qtyByCode}
                onAdd={handleAdd}
              />
            )}
            {tab === 'spread' && <SpreadBoard products={dataset.products} />}
            {tab === 'drops' && <DropBoard products={dataset.products} history={history} />}
            {tab === 'jetso' && <JetsoPanel items={jetso} />}
          </div>
        )}

        <footer className="mt-10 border-t border-line/80 pt-5 text-[11px] leading-relaxed text-muted">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-ink/80">香港今日著數</span>
            <span className="hidden h-1 w-1 rounded-full bg-line sm:block" />
            <span>超市格價 · 智能購物籃 · 全港優惠 · 每日更新</span>
            {loading && <span className="text-forest-600">更新中…</span>}
          </div>
          <p className="mt-2 max-w-[720px]">
            資料來源：消費者委員會「格價資訊通」、Jetso Club RSS 及 hk-deals 優惠資料庫（每日 3 次匯入）。
            價格為各超市單件價，優惠、貨品供應及實際收費以店舖為準；本網站非官方網站，只供參考。
          </p>
          <p className="mt-1">每日 08:00 / 12:00 / 18:00（香港時間）自動更新 · 保留 7 日價格走勢</p>
        </footer>
      </main>

      <MobileTabBar
        tab={tab}
        onTab={setTab}
        basketCount={count}
        onOpenBasket={() => setBasketOpen(true)}
      />

      <BasketDrawer
        open={basketOpen}
        summary={summary}
        onClose={() => setBasketOpen(false)}
        onQty={setQty}
        onRemove={remove}
        onClear={clear}
        onDemo={handleDemo}
        onBrowse={() => {
          setBasketOpen(false);
          setTab('compare');
        }}
      />

      {toast && (
        <div
          key={toast.id}
          role="status"
          className="fixed bottom-[86px] left-1/2 z-[60] max-w-[92vw] -translate-x-1/2 animate-toast-in truncate rounded-full bg-ink px-4 py-2.5 text-[12.5px] text-white shadow-lift md:bottom-8"
        >
          {toast.message}
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {TABS.find((item) => item.key === tab)?.label}
      </span>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="mt-6 space-y-3 md:mt-8" aria-busy="true" aria-label="載入中">
      <div className="flex gap-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-10 w-24 animate-pulse rounded-full border border-line bg-white/70" />
        ))}
      </div>
      <div className="h-12 animate-pulse rounded-full border border-line bg-white/70" />
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line/60 px-4 py-3 last:border-0">
            <div className="h-10 w-10 animate-pulse rounded-xl bg-cream-200" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 animate-pulse rounded bg-cream-200" />
              <div className="h-2.5 w-1/4 animate-pulse rounded bg-cream-100" />
            </div>
            <div className="h-4 w-16 animate-pulse rounded bg-cream-200" />
          </div>
        ))}
      </div>
    </div>
  );
}
