'use client';

import { useEffect } from 'react';
import { BasketIllustration } from '@/components/BasketIllustration';
import { CloseIcon, MinusIcon, PlusIcon, TrashIcon } from '@/components/Icons';
import { ProductThumb } from '@/components/ProductThumb';
import type { BasketSummary } from '@/lib/basket';
import { formatCents } from '@/lib/format';
import { storeMeta } from '@/lib/stores';

interface BasketDrawerProps {
  open: boolean;
  summary: BasketSummary;
  onClose: () => void;
  onQty: (code: string, qty: number) => void;
  onRemove: (code: string) => void;
  onClear: () => void;
  onDemo: () => void;
  onBrowse: () => void;
}

export function BasketDrawer({
  open,
  summary,
  onClose,
  onQty,
  onRemove,
  onClear,
  onDemo,
  onBrowse,
}: BasketDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  const {
    lines,
    itemCount,
    unitCount,
    splitTotalCents,
    storeTotals,
    bestSingle,
    savingsCents,
    savingsPct,
    storesUsed,
    offerSavingCents,
  } = summary;

  const hasItems = lines.length > 0;
  const usedStores = storeTotals.filter((store) => store.covered > 0);
  const singleBar = hasItems ? Math.max(splitTotalCents, bestSingle?.totalCents ?? splitTotalCents) : 1;
  const splitWidth = hasItems && singleBar > 0 ? (splitTotalCents / singleBar) * 100 : 0;
  const singleWidth =
    hasItems && bestSingle && singleBar > 0 ? (bestSingle.totalCents / singleBar) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="購物清單">
      <button
        type="button"
        aria-label="關閉購物清單"
        onClick={onClose}
        className="absolute inset-0 w-full bg-ink/40 backdrop-blur-[2px]"
      />

      <div className="absolute inset-x-0 bottom-0 flex max-h-[92vh] animate-slide-up flex-col rounded-t-3xl bg-cream-50 shadow-2xl md:inset-y-0 md:left-auto md:right-0 md:h-full md:max-h-none md:w-[452px] md:animate-slide-in md:rounded-none md:rounded-l-3xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[17px] font-semibold text-ink">購物清單</h2>
            <p className="mt-0.5 text-[11.5px] text-muted">
              {hasItems ? `${itemCount} 款 · 共 ${unitCount} 件` : '未加入任何貨品'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-white hover:text-ink"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {!hasItems ? (
            <div className="flex flex-col items-center px-4 py-10 text-center">
              <BasketIllustration className="h-28 w-28" />
              <p className="mt-3 text-[15px] font-semibold text-ink">購物籃仲係空嘅</p>
              <p className="mt-1 max-w-[260px] text-[12.5px] leading-relaxed text-muted">
                加入貨品之後，我會自動比較每間超市，話你知分開買定一間買最抵。
              </p>
              <button
                type="button"
                onClick={onDemo}
                className="mt-5 w-full max-w-[260px] rounded-full bg-forest-700 px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-forest-800"
              >
                載入示範購物籃
              </button>
              <button
                type="button"
                onClick={onBrowse}
                className="mt-2.5 text-[12px] text-muted underline decoration-line underline-offset-4 hover:text-ink"
              >
                自己揀貨品
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-forest-700 p-4 text-white shadow-lift">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-white/60">分開買總額</p>
                    <p className="mt-0.5 text-[26px] font-bold leading-none tabular" data-testid="basket-split-total">
                      HK$ {formatCents(splitTotalCents)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/10 px-3 py-2 text-right">
                    <p className="text-[10.5px] text-white/60">預計慳錢</p>
                    <p className="mt-0.5 text-[17px] font-bold leading-none text-[#C6EBD2] tabular" data-testid="basket-savings">
                      HK$ {formatCents(savingsCents)}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 space-y-1.5">
                  <div className="flex items-center gap-2 text-[10.5px] text-white/55">
                    <span className="w-[92px] shrink-0">分開 {storesUsed} 間買</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                      <span
                        className="block h-full rounded-full bg-[#7FD3A5]"
                        style={{ width: `${splitWidth}%` }}
                      />
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10.5px] text-white/55">
                    <span className="w-[92px] shrink-0">
                      {bestSingle ? `全單${storeMeta(bestSingle.store).short}` : '單一超市'}
                    </span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                      <span
                        className="block h-full rounded-full bg-white/45"
                        style={{ width: `${singleWidth}%` }}
                      />
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/10 pt-2.5 text-[11px] text-white/65">
                  {bestSingle ? (
                    <span>
                      最平單一超市：{storeMeta(bestSingle.store).name} HK$ {formatCents(bestSingle.totalCents)}
                      {savingsPct > 0 ? `（慳 ${savingsPct.toFixed(1)}%）` : '（已最抵）'}
                    </span>
                  ) : (
                    <span>冇單一超市齊貨，分開買係唯一選擇</span>
                  )}
                  {offerSavingCents > 0 && (
                    <span className="text-[#C6EBD2]">
                      多件優惠再慳 HK$ {formatCents(offerSavingCents)}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  各超市如果一次過買齊
                </h3>
                <ul className="mt-2 overflow-hidden rounded-2xl border border-line bg-white">
                  {usedStores.map((store) => {
                    const meta = storeMeta(store.store);
                    const isBest = bestSingle?.store === store.store;
                    return (
                      <li
                        key={store.store}
                        className={`flex items-center gap-2.5 border-b border-line/60 px-3 py-2 last:border-0 ${
                          isBest ? 'bg-forest-50/70' : ''
                        }`}
                      >
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color }} />
                        <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink">
                          {meta.name}
                          <span className="ml-1.5 text-[10.5px] text-muted">
                            {store.covered}/{itemCount} 件
                            {store.missing > 0 ? ` · 欠 ${store.missing}` : ''}
                          </span>
                        </span>
                        {isBest && (
                          <span className="rounded-full bg-forest-600 px-1.5 py-[1px] text-[9px] font-semibold text-white">
                            最平
                          </span>
                        )}
                        <span className="shrink-0 text-[12px] font-semibold tabular text-ink/80">
                          ${formatCents(store.totalCents)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="mt-4">
                <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  貨品（{itemCount}）
                </h3>
                <ul className="mt-2 space-y-2">
                  {lines.map((line) => {
                    const meta = storeMeta(line.store);
                    return (
                      <li
                        key={line.code}
                        className="rounded-2xl border border-line bg-white p-2.5"
                        data-testid="basket-line"
                      >
                        <div className="flex items-start gap-2.5">
                          <ProductThumb category={line.product.category} size={38} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-1.5">
                              <p className="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-ink">
                                {line.product.name}
                              </p>
                              <button
                                type="button"
                                onClick={() => onRemove(line.code)}
                                aria-label={`移除 ${line.product.name}`}
                                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted/70 transition hover:bg-red-50 hover:text-red-500"
                              >
                                <TrashIcon className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10.5px] text-muted">
                              <span
                                className="inline-flex items-center gap-1 rounded px-1 py-[1px]"
                                style={{ backgroundColor: meta.soft, color: meta.color }}
                              >
                                {meta.name}
                              </span>
                              <span className="tabular">${formatCents(line.unitCents)} / 件</span>
                              {line.offerText && (
                                <span className="rounded bg-gold/10 px-1 py-[1px] text-gold">
                                  {line.offerText}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between border-t border-line/60 pt-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onQty(line.code, line.qty - 1)}
                              aria-label={`減少 ${line.product.name}`}
                              className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink/70 transition hover:border-forest-300 hover:bg-forest-50"
                            >
                              <MinusIcon className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-[12.5px] font-semibold tabular" data-testid="line-qty">
                              {line.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onQty(line.code, line.qty + 1)}
                              aria-label={`增加 ${line.product.name}`}
                              className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink/70 transition hover:border-forest-300 hover:bg-forest-50"
                            >
                              <PlusIcon className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="text-right">
                            <span className="text-[13px] font-bold tabular text-forest-700">
                              HK$ {formatCents(line.costCents)}
                            </span>
                            {line.savedCents > 0 && (
                              <span className="ml-1 text-[10px] text-gold">
                                慳 ${formatCents(line.savedCents)}
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          )}
        </div>

        {hasItems && (
          <div className="border-t border-line bg-cream-50/95 px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClear}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-white text-muted transition hover:text-red-500"
                aria-label="清空購物清單"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-10 flex-1 rounded-full bg-forest-700 text-[13px] font-semibold text-white transition hover:bg-forest-800"
              >
                繼續格價
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] text-muted">
              價錢為單件價，已自動套用多件優惠；以店舖實際收費為準
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
