'use client';

import { useMemo } from 'react';
import { ProductThumb } from '@/components/ProductThumb';
import { Sparkline } from '@/components/Sparkline';
import { TrendDownIcon } from '@/components/Icons';
import { priceDrops } from '@/lib/deals';
import { formatCents, formatPercent } from '@/lib/format';
import { storeMeta } from '@/lib/stores';
import type { PriceHistory, Product } from '@/lib/types';

export function DropBoard({
  products,
  history,
}: {
  products: Product[];
  history: PriceHistory | null;
}) {
  const all = useMemo(() => priceDrops(products, history), [products, history]);
  const rows = all.slice(0, 28);
  const averageDrop = all.length
    ? all.reduce((sum, row) => sum + row.dropPct, 0) / all.length
    : 0;

  return (
    <section aria-labelledby="drops-title" className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="drops-title" className="text-[19px] font-semibold tracking-tight text-ink md:text-[22px]">
            今日跌價
          </h2>
          <p className="mt-1 text-[12.5px] text-muted">
            同昨日最低價比較；今日未變，就列出由 7 日高位回落嘅貨品
          </p>
        </div>
        {rows.length > 0 && (
          <div className="rounded-full border border-forest-100 bg-forest-50 px-3.5 py-1.5 text-[12px] text-forest-700">
            <strong className="font-semibold">{all.length}</strong> 件跌價 · 平均{' '}
            <strong className="font-semibold">-{formatPercent(averageDrop, 1)}</strong>
          </div>
        )}
      </div>

      {!history ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl border border-line bg-white/70" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-line bg-white/70 px-6 py-14 text-center">
          <div className="text-3xl">🌤️</div>
          <p className="mt-3 text-[14px] font-semibold text-ink">今日未見跌價</p>
          <p className="mt-1 text-[12.5px] text-muted">價格同昨日一樣，可以睇下「差價榜」執平貨。</p>
        </div>
      ) : (
        <ol className="mt-4 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          {rows.map((row) => (
            <li
              key={row.product.code}
              className="flex items-center gap-3 border-b border-line/60 px-3.5 py-3 last:border-0 hover:bg-cream-50/60 sm:px-4"
            >
              <ProductThumb category={row.product.category} size={40} className="hidden sm:grid" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[13.5px] font-semibold text-ink">{row.product.name}</span>
                  {row.sevenDayLow && (
                    <span className="shrink-0 rounded-full bg-gold/10 px-1.5 py-[1px] text-[9.5px] font-semibold text-gold">
                      7 日低位
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                  <span className="shrink-0 rounded bg-cream-100 px-1 py-[0.5px] text-[9.5px] leading-tight text-muted">
                    {row.basis === 'yesterday' ? '昨日' : '7 日高位'}
                  </span>
                  <span className="tabular line-through decoration-line">
                    ${formatCents(row.fromCents)}
                  </span>
                  <span className="text-line">→</span>
                  <span className="font-semibold text-forest-700 tabular">
                    ${formatCents(row.toCents)}
                  </span>
                  <span className="hidden truncate sm:inline">
                    · {storeMeta(row.toStore).name}
                  </span>
                </div>
              </div>
              <Sparkline values={row.series} className="hidden shrink-0 sm:block" />
              <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-forest-50 px-2 py-1 text-forest-700">
                <TrendDownIcon className="h-3 w-3" />
                <span className="text-[12px] font-bold tabular">{formatPercent(row.dropPct, 0)}</span>
              </div>
              <div className="w-[84px] shrink-0 whitespace-nowrap text-right text-[11.5px] font-semibold text-ink/70 tabular">
                -HK$ {formatCents(row.dropCents)}
              </div>
            </li>
          ))}
        </ol>
      )}

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <span aria-hidden="true">ℹ️</span>
        跌價以各超市單件價計算，未計多件優惠；消委會貨品價格每日更新，有時隔日先見變動，所以同時列出 7 日高位回落嘅貨品。資料每日 08:00、12:00、18:00 更新。
      </p>
    </section>
  );
}
