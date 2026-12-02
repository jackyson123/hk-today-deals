'use client';

import { useMemo, useState } from 'react';
import { ProductThumb } from '@/components/ProductThumb';
import { biggestSpreads } from '@/lib/deals';
import { formatCents, formatPercent } from '@/lib/format';
import { storeMeta } from '@/lib/stores';
import type { Product } from '@/lib/types';

type Mode = 'pct' | 'amount';

export function SpreadBoard({ products }: { products: Product[] }) {
  const [mode, setMode] = useState<Mode>('pct');
  const rows = useMemo(() => biggestSpreads(products, 28, mode), [products, mode]);
  const top = rows[0];
  const maxSpread = rows.reduce((max, row) => Math.max(max, row.spreadPct), 1);

  return (
    <section aria-labelledby="spread-title" className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="spread-title" className="text-[19px] font-semibold tracking-tight text-ink md:text-[22px]">
            今日差價榜
          </h2>
          <p className="mt-1 text-[12.5px] text-muted">
            同一件貨，唔同超市價格可以差好遠 — 買之前睇一睇
          </p>
        </div>
        <div className="flex rounded-full border border-line bg-white p-0.5 text-[12px]" role="group" aria-label="差價排序方式">
          {(
            [
              ['pct', '按百分比'],
              ['amount', '按金額'],
            ] as [Mode, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              aria-pressed={mode === key}
              className={`rounded-full px-3 py-1.5 transition ${
                mode === key ? 'bg-forest-700 font-semibold text-white' : 'text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {top && (
        <div className="mt-4 rounded-2xl border border-forest-100 bg-forest-50/70 px-4 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div className="text-[12px] text-forest-800/70">
              全場最大差價
              <span className="ml-2 text-[20px] font-bold text-forest-700 tabular">
                {mode === 'pct'
                  ? formatPercent(top.spreadPct, 0)
                  : `HK$ ${formatCents(top.spreadCents)}`}
              </span>
            </div>
            <div className="text-[11.5px] text-forest-700/70">
              {storeMeta(top.minStore).short} ${formatCents(top.minCents)}
              <span className="mx-1 text-forest-700/40">↔</span>
              {storeMeta(top.maxStore).short} ${formatCents(top.maxCents)}
            </div>
          </div>
          <div className="mt-0.5 truncate text-[12.5px] text-forest-800/80">{top.product.name}</div>
        </div>
      )}

      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-white/70 px-6 py-12 text-center text-[13px] text-muted">
          今日資料未有跨超市差價。
        </p>
      ) : (
        <ol className="mt-3 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          {rows.map((row, index) => {
            const barWidth = Math.max(4, (row.spreadPct / maxSpread) * 100);
            const isTop3 = index < 3;
            return (
              <li
                key={row.product.code}
                className="flex items-center gap-3 border-b border-line/60 px-3.5 py-3 last:border-0 hover:bg-cream-50/60 sm:px-4"
              >
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11.5px] font-bold tabular ${
                    isTop3 ? 'bg-forest-700 text-white' : 'bg-cream-100 text-muted'
                  }`}
                >
                  {index + 1}
                </span>
                <ProductThumb category={row.product.category} size={40} className="hidden sm:grid" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-semibold text-ink">{row.product.name}</div>
                  <div className="mt-0.5 truncate text-[11px] text-muted">
                    {storeMeta(row.minStore).short} ${formatCents(row.minCents)}
                    <span className="mx-1 text-line">→</span>
                    {storeMeta(row.maxStore).short} ${formatCents(row.maxCents)}
                    <span className="ml-1 text-muted/70">· {row.storeCount} 間超市</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-cream-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-forest-400 to-forest-600"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[15px] font-bold text-forest-700 tabular">
                    {formatPercent(row.spreadPct, 0)}
                  </div>
                  <div className="text-[10.5px] text-gold tabular">HK$ {formatCents(row.spreadCents)}</div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
