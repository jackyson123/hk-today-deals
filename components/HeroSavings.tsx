'use client';

import { BasketIllustration } from '@/components/BasketIllustration';
import { ChevronRightIcon, SparkIcon } from '@/components/Icons';
import { formatCents } from '@/lib/format';
import { storeMeta } from '@/lib/stores';

interface HeroSavingsProps {
  savingsCents: number;
  itemCount: number;
  unitCount: number;
  storesUsed: number;
  bestSingleStore: string | null;
  productCount: number;
  storeCount: number;
  historyDays: number;
  onOpenBasket: () => void;
  onDemoBasket: () => void;
  onStartComparing: () => void;
}

export function HeroSavings({
  savingsCents,
  itemCount,
  unitCount,
  storesUsed,
  bestSingleStore,
  productCount,
  storeCount,
  historyDays,
  onOpenBasket,
  onDemoBasket,
  onStartComparing,
}: HeroSavingsProps) {
  const empty = itemCount === 0;

  let subline: string;
  if (empty) {
    subline = '加入貨品，自動分配最抵超市組合';
  } else if (bestSingleStore && savingsCents > 0) {
    const name = storeMeta(bestSingleStore).name;
    subline = `分開 ${storesUsed} 間超市買，比全單喺${name}平 HK$ ${formatCents(savingsCents)}`;
  } else if (bestSingleStore) {
    subline = `全單喺${storeMeta(bestSingleStore).name}買已經最抵`;
  } else {
    subline = `分開 ${storesUsed} 間超市買 · 暫時冇單一超市齊貨`;
  }

  return (
    <section
      aria-labelledby="hero-title"
      className="relative mt-4 overflow-hidden rounded-[22px] bg-forest-700 text-white shadow-lift md:mt-6 md:rounded-[24px]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-forest-400/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-forest-900/40 blur-3xl"
      />

      <div className="relative px-4 py-4 md:px-8 md:py-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
          <div className="flex min-w-0 items-center gap-3 md:gap-6">
            <BasketIllustration className="h-16 w-16 shrink-0 drop-shadow-sm sm:h-[92px] sm:w-[92px] md:h-[118px] md:w-[118px]" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                <h1
                  id="hero-title"
                  className="text-[18px] font-semibold tracking-tight md:text-[25px]"
                >
                  智能購物籃最佳化
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2 py-[2px] text-[10px] font-medium text-white/85 ring-1 ring-inset ring-white/15">
                  <SparkIcon className="h-2.5 w-2.5" />
                  AI 建議
                </span>
              </div>
              <p className="mt-0.5 hidden text-[12px] text-white/65 sm:block md:text-[13px]">
                根據各超市最低價，自動分配最佳購買組合
              </p>

              <div className="mt-2 flex flex-col gap-y-0.5 md:mt-3 md:flex-row md:flex-wrap md:items-baseline md:gap-x-2.5">
                <span className="text-[10.5px] text-white/60 md:text-[12px]">預計慳錢</span>
                <span
                  data-testid="savings-amount"
                  className="tabular text-[27px] font-bold leading-none tracking-tight md:text-[38px]"
                >
                  HK$ {formatCents(savingsCents)}
                </span>
              </div>
              <p className="mt-1 text-[10.5px] leading-snug text-white/55 md:mt-1.5 md:text-[11px]" data-testid="savings-subline">
                {subline}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-1.5 md:w-[196px] md:gap-2.5">
            <button
              type="button"
              onClick={empty ? onStartComparing : onOpenBasket}
              data-testid="hero-basket-cta"
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-white px-5 text-[13px] font-semibold text-forest-800 shadow-sm transition hover:bg-cream-50 md:h-11 md:text-[13.5px]"
            >
              {empty ? '開始格價' : `查看購物清單（${unitCount}）`}
              <ChevronRightIcon className="h-4 w-4" />
            </button>
            {empty ? (
              <button
                type="button"
                onClick={onDemoBasket}
                data-testid="demo-basket"
                className="text-center text-[11px] text-white/65 underline decoration-white/30 underline-offset-4 transition hover:text-white"
              >
                或者載入示範購物籃睇效果
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenBasket}
                className="text-center text-[11px] text-white/65 underline decoration-white/30 underline-offset-4 transition hover:text-white md:text-right"
              >
                已選 {itemCount} 件貨品
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 hidden flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-2.5 text-[11px] text-white/50 sm:flex md:mt-4 md:pt-3">
          <span>{productCount.toLocaleString('en-HK')} 件貨品</span>
          <span className="h-1 w-1 rounded-full bg-white/25" />
          <span>{storeCount} 間超市</span>
          <span className="h-1 w-1 rounded-full bg-white/25" />
          <span>{historyDays} 日價格走勢</span>
          <span className="ml-auto hidden text-white/40 sm:inline">
            資料：消委會格價資訊通 · 每日更新
          </span>
        </div>
      </div>
    </section>
  );
}
