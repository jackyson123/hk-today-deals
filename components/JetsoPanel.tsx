'use client';

import { useEffect, useMemo, useState } from 'react';
import { CloseIcon, ExternalIcon, InfoIcon, RefreshIcon, SearchIcon, TagIcon } from '@/components/Icons';
import {
  catalogStats,
  categoryEmoji,
  categoryFacets,
  expiryLabel,
  merchantFacets,
  searchCatalog,
  sortCatalog,
  updatedLabel,
  type CatalogDeal,
  type CatalogSort,
} from '@/lib/dealsCatalog';
import type { JetsoItem } from '@/lib/types';
import { useCatalogDeals } from '@/lib/useCatalogDeals';

const PAGE_SIZE = 24;

const SORT_LABEL: Record<CatalogSort, string> = {
  fresh: '最新更新',
  ending: '就快完',
  discount: '折扣最大',
};

function expiryTone(daysLeft: number | null): string {
  if (daysLeft === null) return 'bg-cream-100 text-muted';
  if (daysLeft <= 0) return 'bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100';
  if (daysLeft <= 3) return 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100';
  return 'bg-cream-100 text-muted';
}

function DealCard({ deal }: { deal: CatalogDeal }) {
  const expiry = expiryLabel(deal);
  const body = (
    <>
      <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
        <span className="inline-flex items-center gap-1 rounded-full bg-forest-50 px-2 py-0.5 font-medium text-forest-700">
          <span aria-hidden>{categoryEmoji(deal.category)}</span>
          {deal.category}
        </span>
        {expiry && (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${expiryTone(deal.daysLeft)}`}>
            {expiry}
          </span>
        )}
        {deal.highlight && (
          <span className="ml-auto inline-flex items-center rounded-full bg-cream-200 px-2 py-0.5 text-[10.5px] font-bold tracking-wide text-gold">
            {deal.highlight}
          </span>
        )}
      </div>

      {deal.merchant ? (
        <>
          <h3 className="mt-2 text-[13.5px] font-bold leading-snug text-ink group-hover:text-forest-800">
            {deal.merchant}
          </h3>
          <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted">{deal.title}</p>
        </>
      ) : (
        <h3 className="mt-2 line-clamp-3 text-[13.5px] font-semibold leading-snug text-ink group-hover:text-forest-800">
          {deal.title}
        </h3>
      )}

      {deal.summary && (
        <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{deal.summary}</p>
      )}

      <div className="mt-auto flex items-center gap-1.5 pt-3 text-[11.5px] font-medium text-forest-700">
        睇詳情
        <ExternalIcon className="h-3 w-3" />
        {deal.source && <span className="ml-auto truncate text-[10.5px] font-normal text-muted">{deal.source}</span>}
      </div>
    </>
  );

  const className =
    'group flex h-full flex-col rounded-2xl border border-line bg-white p-3.5 shadow-card transition hover:-translate-y-0.5 hover:border-forest-200 hover:shadow-lift';

  if (!deal.url) {
    return (
      <li data-testid="jetso-card" className={className}>
        {body}
      </li>
    );
  }

  return (
    <li data-testid="jetso-card">
      <a href={deal.url} target="_blank" rel="noreferrer noopener" className={className}>
        {body}
      </a>
    </li>
  );
}

function Skeleton() {
  return (
    <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="優惠載入中">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="rounded-2xl border border-line bg-white p-3.5">
          <div className="flex gap-1.5">
            <div className="h-4 w-16 animate-pulse rounded-full bg-cream-200" />
            <div className="h-4 w-12 animate-pulse rounded-full bg-cream-100" />
          </div>
          <div className="mt-3 h-3.5 w-1/2 animate-pulse rounded bg-cream-200" />
          <div className="mt-2 h-2.5 w-4/5 animate-pulse rounded bg-cream-100" />
          <div className="mt-1.5 h-2.5 w-2/3 animate-pulse rounded bg-cream-100" />
        </div>
      ))}
    </div>
  );
}

export function JetsoPanel({ items }: { items: JetsoItem[] }) {
  const { status, deals, expiredCount, updatedAt, error, reload } = useCatalogDeals(items);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [merchant, setMerchant] = useState<string | null>(null);
  const [sort, setSort] = useState<CatalogSort>('fresh');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const categories = useMemo(() => categoryFacets(deals), [deals]);
  const merchants = useMemo(() => merchantFacets(deals), [deals]);
  const stats = useMemo(() => catalogStats(deals), [deals]);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [query, category, merchant, sort]);

  const filtered = useMemo(() => {
    let rows = deals;
    if (category) rows = rows.filter((deal) => deal.category === category);
    if (merchant) rows = rows.filter((deal) => deal.merchants.includes(merchant));
    rows = searchCatalog(rows, query);
    return sortCatalog(rows, sort);
  }, [deals, category, merchant, query, sort]);

  const visible = filtered.slice(0, limit);
  const hasFilters = Boolean(query || category || merchant);
  const updated = updatedLabel(updatedAt);

  const resetFilters = () => {
    setQuery('');
    setCategory(null);
    setMerchant(null);
  };

  return (
    <section aria-labelledby="jetso-title" className="animate-fade-up" data-testid="jetso-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 id="jetso-title" className="text-[19px] font-semibold tracking-tight text-ink md:text-[22px]">
              優惠情報
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-medium ${
                status === 'fallback'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-forest-50 text-forest-700'
              }`}
              data-testid="jetso-source"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  status === 'fallback' ? 'bg-amber-500' : status === 'loading' ? 'bg-muted' : 'bg-forest-500'
                }`}
              />
              {status === 'fallback' ? 'RSS 後備' : status === 'loading' ? '連線中' : '即時優惠庫'}
            </span>
          </div>
          <p className="mt-1 text-[12.5px] text-muted">
            超市、便利店、餐廳、網購優惠一次過搜，會自動剔走過期嘅
          </p>
        </div>

        <div className="flex items-baseline gap-1.5">
          <span data-testid="jetso-total" className="text-[24px] font-semibold leading-none tabular text-ink">
            {status === 'loading' ? '—' : stats.total.toLocaleString('en-HK')}
          </span>
          <span className="text-[11px] text-muted">個優惠</span>
        </div>
      </div>

      {status === 'fallback' && (
        <div
          data-testid="jetso-fallback"
          className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-2xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-amber-800"
        >
          <InfoIcon className="h-3.5 w-3.5 shrink-0" />
          <span>
            即時優惠庫暫時連唔到（{error ?? '連線失敗'}），下面係 Jetso Club 最新著數。
          </span>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200 hover:bg-amber-100"
          >
            <RefreshIcon className="h-3 w-3" />
            再試
          </button>
        </div>
      )}

      {status === 'loading' ? (
        <Skeleton />
      ) : (
        <>
          <div className="mt-4 flex flex-col gap-2.5">
            <label className="relative block">
              <span className="sr-only">搜尋優惠</span>
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜尋商戶或優惠（惠康、買1送1、壽司…）"
                data-testid="jetso-search"
                className="h-11 w-full rounded-full border border-line bg-white pl-10 pr-10 text-[13.5px] text-ink placeholder:text-muted/70 focus:border-forest-400 focus:outline-none focus:ring-2 focus:ring-forest-100"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="清除搜尋"
                  className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-cream-100"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </label>

            <div
              className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5"
              role="group"
              aria-label="優惠分類"
            >
              <button
                type="button"
                onClick={() => setCategory(null)}
                aria-pressed={category === null}
                data-testid="jetso-cat-all"
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] transition ${
                  category === null
                    ? 'border-forest-700 bg-forest-700 font-semibold text-white shadow-sm'
                    : 'border-line bg-white/80 text-ink hover:border-forest-200 hover:bg-white'
                }`}
              >
                <TagIcon className="h-3.5 w-3.5" />
                全部
                <span className="tabular text-[11px] opacity-70">{stats.total}</span>
              </button>
              {categories.map((facet) => {
                const active = category === facet.name;
                return (
                  <button
                    key={facet.name}
                    type="button"
                    onClick={() => setCategory(active ? null : facet.name)}
                    aria-pressed={active}
                    data-testid={`jetso-cat-${facet.name}`}
                    className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] transition ${
                      active
                        ? 'border-forest-700 bg-forest-700 font-semibold text-white shadow-sm'
                        : 'border-line bg-white/80 text-ink hover:border-forest-200 hover:bg-white'
                    }`}
                  >
                    <span aria-hidden>{categoryEmoji(facet.name)}</span>
                    {facet.name}
                    <span className="tabular text-[11px] opacity-70">{facet.count}</span>
                  </button>
                );
              })}
            </div>

            {merchants.length > 0 && (
              <div
                className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1"
                role="group"
                aria-label="商戶篩選"
              >
                <button
                  type="button"
                  onClick={() => setMerchant(null)}
                  aria-pressed={merchant === null}
                  data-testid="jetso-merchant-all"
                  className={`h-7 shrink-0 rounded-full border px-2.5 text-[11.5px] transition ${
                    merchant === null
                      ? 'border-forest-300 bg-forest-50 font-semibold text-forest-700'
                      : 'border-line bg-white/70 text-muted hover:text-ink'
                  }`}
                >
                  全部商戶
                </button>
                {merchants.map((facet) => {
                  const active = merchant === facet.name;
                  return (
                    <button
                      key={facet.name}
                      type="button"
                      onClick={() => setMerchant(active ? null : facet.name)}
                      aria-pressed={active}
                      data-testid={`jetso-merchant-${facet.name}`}
                      className={`h-7 shrink-0 rounded-full border px-2.5 text-[11.5px] transition ${
                        active
                          ? 'border-forest-300 bg-forest-50 font-semibold text-forest-700'
                          : 'border-line bg-white/70 text-muted hover:text-ink'
                      }`}
                    >
                      {facet.name}
                      <span className="ml-1 tabular opacity-60">{facet.count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
            <span data-testid="jetso-count">
              顯示 <strong className="font-semibold text-ink">{filtered.length.toLocaleString('en-HK')}</strong> 個優惠
            </span>
            {expiredCount > 0 && status === 'live' && (
              <>
                <span className="hidden h-1 w-1 rounded-full bg-line sm:block" />
                <span data-testid="jetso-expired" className="hidden sm:inline">
                  已自動隱藏 {expiredCount} 個過期
                </span>
              </>
            )}
            {updated && status === 'live' && (
              <>
                <span className="hidden h-1 w-1 rounded-full bg-line sm:block" />
                <span className="hidden sm:inline">{updated} 更新</span>
              </>
            )}
            <div className="ml-auto flex items-center gap-2.5">
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[12px] font-medium text-forest-700 underline decoration-forest-200 underline-offset-4 hover:text-forest-800"
                >
                  清除篩選
                </button>
              )}
              <label className="flex shrink-0 items-center gap-1.5 text-[12px] text-muted">
                <span className="hidden sm:inline">排序</span>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as CatalogSort)}
                  data-testid="jetso-sort"
                  className="h-8 rounded-full border border-line bg-white px-2.5 pr-6 text-[12px] text-ink focus:border-forest-400 focus:outline-none"
                >
                  {(Object.keys(SORT_LABEL) as CatalogSort[]).map((key) => (
                    <option key={key} value={key}>
                      {SORT_LABEL[key]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-line bg-white/70 px-6 py-14 text-center">
              <div className="text-3xl">🎁</div>
              <p className="mt-3 text-[14px] font-semibold text-ink">
                {deals.length === 0 ? '暫時未有新優惠' : '搵唔到符合嘅優惠'}
              </p>
              <p className="mt-1 text-[12.5px] text-muted">
                {deals.length === 0
                  ? '優惠庫每日 08:00、14:00、20:00 更新，轉頭再睇。'
                  : '試下另一個關鍵字，或者清除篩選睇全部優惠。'}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 rounded-full bg-forest-700 px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-forest-800"
                >
                  清除篩選
                </button>
              )}
            </div>
          ) : (
            <>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3" data-testid="jetso-list">
                {visible.map((deal) => (
                  <DealCard key={deal.id} deal={deal} />
                ))}
              </ul>
              {filtered.length > visible.length && (
                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setLimit((n) => n + PAGE_SIZE)}
                    data-testid="jetso-loadmore"
                    className="rounded-full border border-line bg-white px-5 py-2 text-[12.5px] font-semibold text-forest-700 transition hover:border-forest-300 hover:bg-forest-50"
                  >
                    載入多 {(Math.min(PAGE_SIZE, filtered.length - visible.length)).toLocaleString('en-HK')} 個（仲有{' '}
                    {(filtered.length - visible.length).toLocaleString('en-HK')} 個）
                  </button>
                </div>
              )}
            </>
          )}

          <p className="mt-4 text-[11px] leading-relaxed text-muted">
            優惠由 hk-deals 優惠資料庫（Jetso Club 等來源）自動匯入，每日 08:00 / 14:00 / 20:00 更新；名額、條款及有效期以商戶最新公告為準。
          </p>
        </>
      )}
    </section>
  );
}
