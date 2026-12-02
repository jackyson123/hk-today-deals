'use client';

import { useEffect, useMemo, useState } from 'react';
import { CategoryChips, StoreChips } from '@/components/Chips';
import { PlusIcon, SearchIcon, CloseIcon, TrendDownIcon } from '@/components/Icons';
import { ProductThumb } from '@/components/ProductThumb';
import { categoryShort } from '@/lib/categories';
import { priceChange, spreadOf, lowestPrice } from '@/lib/deals';
import { formatCents } from '@/lib/format';
import { offerLabel } from '@/lib/offers';
import { matchesQuery } from '@/lib/search';
import { storeMeta } from '@/lib/stores';
import type { Dataset, PriceHistory, Product } from '@/lib/types';

type SortKey = 'smart' | 'price-asc' | 'price-desc' | 'name';

const PAGE_SIZE = 30;

interface CompareViewProps {
  dataset: Dataset;
  history: PriceHistory | null;
  searchIndex: Map<string, string>;
  qtyByCode: Map<string, number>;
  onAdd: (product: Product) => void;
}

function priceOf(product: Product, store: string): number | null {
  const row = product.prices.find((p) => p.store === store);
  return row ? row.cents : null;
}

function offerOf(product: Product, store: string): string | null {
  const row = product.offers.find((o) => o.store === store);
  return row ? row.text : null;
}

function AddButton({
  product,
  qty,
  onAdd,
  variant = 'icon',
}: {
  product: Product;
  qty: number;
  onAdd: (product: Product) => void;
  variant?: 'icon' | 'pill';
}) {
  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={() => onAdd(product)}
        aria-label={`加入 ${product.name} 到購物清單`}
        className={`flex h-8 items-center gap-1 rounded-full px-3 text-[12px] font-semibold transition ${
          qty > 0
            ? 'bg-forest-600 text-white hover:bg-forest-700'
            : 'bg-forest-50 text-forest-700 ring-1 ring-inset ring-forest-200 hover:bg-forest-100'
        }`}
      >
        <PlusIcon className="h-3.5 w-3.5" />
        {qty > 0 ? `已加 ${qty}` : '加入'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onAdd(product)}
      aria-label={`加入 ${product.name} 到購物清單`}
      className={`ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border transition ${
        qty > 0
          ? 'border-forest-500 bg-forest-600 text-white'
          : 'border-line text-muted hover:border-forest-500 hover:bg-forest-600 hover:text-white'
      }`}
    >
      {qty > 0 ? (
        <span className="text-[11px] font-bold tabular">{qty}</span>
      ) : (
        <PlusIcon className="h-4 w-4" />
      )}
    </button>
  );
}

export function CompareView({ dataset, history, searchIndex, qtyByCode, onAdd }: CompareViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [store, setStore] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>('smart');
  const [limit, setLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [query, category, store, sort]);

  const filtered = useMemo(() => {
    const rows = dataset.products.filter((product) => {
      if (category && product.category !== category) return false;
      if (store && !product.prices.some((p) => p.store === store)) return false;
      if (query && !matchesQuery(product, query, searchIndex)) return false;
      return true;
    });

    const lowest = (product: Product) => lowestPrice(product)?.cents ?? Number.MAX_SAFE_INTEGER;

    switch (sort) {
      case 'price-asc':
        return [...rows].sort((a, b) => lowest(a) - lowest(b));
      case 'price-desc':
        return [...rows].sort((a, b) => lowest(b) - lowest(a));
      case 'name':
        return [...rows].sort((a, b) => a.name.localeCompare(b.name, 'zh-HK'));
      default:
        return [...rows].sort((a, b) => {
          const spreadA = spreadOf(a);
          const spreadB = spreadOf(b);
          return (
            (spreadB?.spreadCents ?? -1) - (spreadA?.spreadCents ?? -1) ||
            b.prices.length - a.prices.length ||
            lowest(a) - lowest(b)
          );
        });
    }
  }, [dataset.products, category, store, query, searchIndex, sort]);

  const visible = filtered.slice(0, limit);
  const columns = store ? [store] : dataset.stores;
  const hasFilters = Boolean(query || category || store);

  const resetFilters = () => {
    setQuery('');
    setCategory(null);
    setStore(null);
  };

  return (
    <section aria-labelledby="compare-title" className="animate-fade-up">
      <h2 id="compare-title" className="sr-only">
        超市價格比較
      </h2>

      <CategoryChips categories={dataset.categories} active={category} onChange={setCategory} />

      <div className="mt-3 flex flex-col gap-3">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <label className="relative block w-full md:max-w-[320px]">
            <span className="sr-only">搜尋貨品</span>
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜尋貨品／品牌（中／英）"
              data-testid="search-input"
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

          <div className="no-scrollbar -mx-1 flex flex-1 items-center gap-1.5 overflow-x-auto px-1 md:justify-start">
            <StoreChips stores={dataset.stores} active={store} onChange={setStore} />
          </div>

        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
          <span data-testid="result-count">
            共 <strong className="font-semibold text-ink">{filtered.length.toLocaleString('en-HK')}</strong> 件貨品
            {hasFilters && dataset.products.length !== filtered.length
              ? `（全部 ${dataset.products.length.toLocaleString('en-HK')} 件）`
              : ''}
          </span>
          <span className="hidden h-1 w-1 rounded-full bg-line sm:block" />
          <span className="hidden sm:inline">價錢為單件價，多件優惠會喺購物清單自動計算</span>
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
                onChange={(event) => setSort(event.target.value as SortKey)}
                data-testid="sort-select"
                className="h-8 rounded-full border border-line bg-white px-2.5 pr-6 text-[12px] text-ink focus:border-forest-400 focus:outline-none"
              >
                <option value="smart">推薦</option>
                <option value="price-asc">價錢低→高</option>
                <option value="price-desc">價錢高→低</option>
                <option value="name">名稱</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-line bg-white/70 px-6 py-14 text-center">
          <div className="text-3xl">🔍</div>
          <p className="mt-3 text-[14px] font-semibold text-ink">搵唔到符合嘅貨品</p>
          <p className="mt-1 text-[12.5px] text-muted">試下另一個關鍵字，或者清除篩選睇全部貨品。</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-full bg-forest-700 px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-forest-800"
          >
            清除篩選
          </button>
        </div>
      ) : (
        <>
          {/* 桌面（1280px+）：9 間超市一齊比較 */}
          <div className="mt-4 hidden overflow-hidden rounded-2xl border border-line bg-white shadow-card xl:block">
            <div className="table-scroll overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-left" data-testid="price-table">
                <caption className="sr-only">各超市貨品價格比較（港幣）</caption>
                <colgroup>
                  <col style={{ width: 276 }} />
                  {columns.map((code) => (
                    <col key={code} style={{ width: 84 }} />
                  ))}
                  <col style={{ width: 142 }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-line bg-cream-50/80">
                    <th
                      scope="col"
                      className="w-[276px] px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted"
                    >
                      產品
                    </th>
                    {columns.map((code) => {
                      const meta = storeMeta(code);
                      return (
                        <th
                          key={code}
                          scope="col"
                          className="w-[84px] px-1 py-3 text-center align-bottom"
                        >
                          <span
                            className="block truncate text-[10.5px] font-bold leading-tight"
                            style={{ color: meta.color }}
                          >
                            {meta.en}
                          </span>
                          <span className="mt-0.5 block truncate text-[10px] font-normal text-muted">
                            {meta.name}
                          </span>
                        </th>
                      );
                    })}
                    <th
                      scope="col"
                      className="w-[142px] px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-muted"
                    >
                      最低價<span className="ml-1 text-[9px] font-normal text-muted/70">HKD</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((product) => {
                    const min = lowestPrice(product);
                    const spread = spreadOf(product);
                    const qty = qtyByCode.get(product.code) ?? 0;
                    const cheapestOffer = min ? offerOf(product, min.store) : null;

                    return (
                      <tr
                        key={product.code}
                        data-testid="product-row"
                        className="group border-b border-line/60 last:border-0 hover:bg-cream-50/60"
                      >
                        <td className="px-3.5 py-2.5 align-middle">
                          <div className="flex items-center gap-2.5">
                            <ProductThumb category={product.category} size={40} />
                            <div className="min-w-0 flex-1">
                              <div className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink">
                                {product.name}
                              </div>
                              <div className="mt-0.5 truncate text-[10.5px] text-muted">
                                {product.brand ? `${product.brand} · ` : ''}
                                {categoryShort(product.category)}
                              </div>
                              {cheapestOffer && (
                                <div className="mt-1 inline-flex max-w-full items-center gap-1 rounded-md bg-gold/10 px-1.5 py-[1px] text-[10px] font-medium text-gold">
                                  <span className="truncate">
                                    {offerLabel(cheapestOffer) ?? cheapestOffer}
                                  </span>
                                  <span className="text-[9.5px] text-gold/70">
                                    @{storeMeta(min!.store).short}
                                  </span>
                                </div>
                              )}
                            </div>
                            <AddButton product={product} qty={qty} onAdd={onAdd} />
                          </div>
                        </td>

                        {columns.map((code) => {
                          const cents = priceOf(product, code);
                          const isLowest = cents != null && min != null && cents === min.cents;
                          const diff = cents != null ? priceChange(product.code, code, cents, history) : null;
                          return (
                            <td
                              key={code}
                              className={`px-1 py-2.5 text-center align-middle ${
                                isLowest ? 'bg-forest-50' : ''
                              }`}
                            >
                              {cents == null ? (
                                <span className="text-[13px] text-line">—</span>
                              ) : (
                                <>
                                  <span
                                    className={`tabular text-[12.5px] ${
                                      isLowest ? 'font-bold text-forest-700' : 'text-ink/75'
                                    }`}
                                  >
                                    ${formatCents(cents)}
                                  </span>
                                  {diff != null && diff < 0 && (
                                    <span className="mt-0.5 flex items-center justify-center gap-0.5 text-[9.5px] font-medium text-forest-600">
                                      <TrendDownIcon className="h-2.5 w-2.5" />
                                      {formatCents(Math.abs(diff))}
                                    </span>
                                  )}
                                  {diff != null && diff > 0 && (
                                    <span className="mt-0.5 block text-[9.5px] text-red-500/80">
                                      ↑{formatCents(diff)}
                                    </span>
                                  )}
                                </>
                              )}
                            </td>
                          );
                        })}

                        <td className="px-2 py-2.5 text-center align-middle">
                          {min && (
                            <div className="inline-flex flex-col items-center whitespace-nowrap rounded-xl bg-forest-50 px-2 py-1.5 ring-1 ring-inset ring-forest-100">
                              <span className="tabular text-[14px] font-bold leading-tight text-forest-700">
                                ${formatCents(min.cents)}
                              </span>
                              <span className="mt-1 flex items-center gap-1 whitespace-nowrap text-[9.5px] leading-tight">
                                <span className="font-semibold text-forest-600">最低價</span>
                                <span className="text-muted/40">·</span>
                                <span className="max-w-[52px] truncate text-muted">
                                  {storeMeta(min.store).short}
                                </span>
                              </span>
                            </div>
                          )}
                          {spread && (
                            <div className="mt-1 text-[9.5px] text-gold">
                              價差 {spread.spreadPct.toFixed(0)}%
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-cream-50/60 px-4 py-3 text-[12px] text-muted">
              <span>
                顯示 {visible.length.toLocaleString('en-HK')} / {filtered.length.toLocaleString('en-HK')} 件
              </span>
              {visible.length < filtered.length ? (
                <button
                  type="button"
                  onClick={() => setLimit((n) => n + PAGE_SIZE)}
                  data-testid="load-more"
                  className="rounded-full border border-line bg-white px-4 py-1.5 text-[12px] font-semibold text-forest-700 transition hover:border-forest-300 hover:bg-forest-50"
                >
                  載入更多
                </button>
              ) : (
                <span className="text-[11px]">已顯示全部</span>
              )}
            </div>
          </div>

          {/* 手機／平板：一卡片一貨品，價錢一目了然 */}
          <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2 xl:hidden" data-testid="product-list">
            {visible.map((product) => {
              const min = lowestPrice(product);
              const spread = spreadOf(product);
              const qty = qtyByCode.get(product.code) ?? 0;
              const cheapestOffer = min ? offerOf(product, min.store) : null;

              return (
                <article
                  key={product.code}
                  data-testid="product-card"
                  className="rounded-2xl border border-line bg-white p-3.5 shadow-card"
                >
                  <div className="flex gap-3">
                    <ProductThumb category={product.category} size={52} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2">
                        <h3 className="min-w-0 flex-1 text-[14px] font-semibold leading-snug text-ink">
                          {product.name}
                        </h3>
                        <div className="shrink-0 text-right">
                          <div className="text-[9.5px] text-muted">最低價</div>
                          <div className="tabular text-[15px] font-bold leading-tight text-forest-700">
                            ${min ? formatCents(min.cents) : '—'}
                          </div>
                        </div>
                      </div>
                      <div className="mt-0.5 truncate text-[10.5px] text-muted">
                        {product.brand ? `${product.brand} · ` : ''}
                        {categoryShort(product.category)}
                        {min ? ` · ${storeMeta(min.store).name}` : ''}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {spread && (
                          <span className="rounded-full bg-gold/10 px-1.5 py-[1px] text-[9.5px] font-medium text-gold">
                            價差 {spread.spreadPct.toFixed(0)}% · {spread.storeCount} 間
                          </span>
                        )}
                        {cheapestOffer && (
                          <span className="rounded-full bg-cream-100 px-1.5 py-[1px] text-[9.5px] text-ink/70">
                            {offerLabel(cheapestOffer) ?? cheapestOffer}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1">
                        {product.prices
                          .slice()
                          .sort((a, b) => a.cents - b.cents)
                          .map((price) => (
                            <span
                              key={price.store}
                              className={`rounded-md px-1.5 py-[2px] text-[10px] tabular ${
                                min && price.cents === min.cents
                                  ? 'bg-forest-600 font-semibold text-white'
                                  : 'bg-cream-100 text-ink/65'
                              }`}
                            >
                              {storeMeta(price.store).short} ${formatCents(price.cents)}
                            </span>
                          ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-line/60 pt-2.5">
                    <span className="text-[10.5px] text-muted">
                      {product.prices.length} 間超市有售
                    </span>
                    <AddButton product={product} qty={qty} onAdd={onAdd} variant="pill" />
                  </div>
                </article>
              );
            })}

            {visible.length < filtered.length && (
              <button
                type="button"
                onClick={() => setLimit((n) => n + PAGE_SIZE)}
                className="mt-1 h-11 rounded-full border border-line bg-white text-[13px] font-semibold text-forest-700 sm:col-span-2"
                data-testid="load-more-mobile"
              >
                載入更多（還有 {(filtered.length - visible.length).toLocaleString('en-HK')} 件）
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
