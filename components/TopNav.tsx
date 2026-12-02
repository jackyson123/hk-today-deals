'use client';

import { CartIcon, ShareIcon } from '@/components/Icons';
import { TABS, type TabKey } from '@/lib/tabs';

interface TopNavProps {
  tab: TabKey;
  onTab: (tab: TabKey) => void;
  dateLabel: string;
  updatedTime: string;
  basketCount: number;
  onOpenBasket: () => void;
  onShare: () => void;
}

export function TopNav({
  tab,
  onTab,
  dateLabel,
  updatedTime,
  basketCount,
  onOpenBasket,
  onShare,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-cream-100/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onTab('compare')}
          className="flex items-center gap-2.5 text-left"
          aria-label="香港今日著數 首頁"
        >
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-forest-700 text-white shadow-sm">
            <CartIcon className="h-[21px] w-[21px]" />
          </span>
          <span className="leading-tight">
            <span className="block text-[17px] font-bold tracking-tight text-ink">
              香港今日著數
            </span>
            <span className="mt-0.5 hidden text-[9.5px] font-semibold uppercase tracking-[0.2em] text-muted sm:block">
              HK Today Deals
            </span>
          </span>
        </button>

        <nav className="ml-4 hidden items-stretch gap-1 self-stretch md:flex" aria-label="主要分頁">
          {TABS.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onTab(item.key)}
                aria-current={active ? 'page' : undefined}
                className={`relative px-3 text-[14px] transition-colors ${
                  active ? 'font-semibold text-forest-700' : 'text-muted hover:text-ink'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-full bg-forest-600" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <span className="hidden items-center gap-1.5 rounded-full border border-line bg-white/70 px-3 py-1.5 text-[11.5px] text-muted lg:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-forest-500" />
            {dateLabel}
            {updatedTime ? ` · ${updatedTime} 更新` : ''}
          </span>
          <button
            type="button"
            onClick={onShare}
            aria-label="分享呢個頁面"
            className="grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink"
          >
            <ShareIcon className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={onOpenBasket}
            data-testid="open-basket"
            className="flex h-10 items-center gap-2 rounded-full bg-forest-700 pl-3 pr-2.5 text-white shadow-sm transition-colors hover:bg-forest-800"
          >
            <CartIcon className="h-[18px] w-[18px]" />
            <span className="hidden text-[13px] font-semibold sm:inline">購物清單</span>
            <span
              data-testid="basket-count"
              className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-white/20 px-1 text-[11px] font-bold tabular"
            >
              {basketCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
