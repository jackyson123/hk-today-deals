'use client';

import { BarsIcon, CartIcon, GridIcon, TagIcon, TrendDownIcon } from '@/components/Icons';
import { TABS, type TabKey } from '@/lib/tabs';

const ICONS = {
  compare: GridIcon,
  spread: BarsIcon,
  drops: TrendDownIcon,
  jetso: TagIcon,
} as const;

export function MobileTabBar({
  tab,
  onTab,
  basketCount,
  onOpenBasket,
}: {
  tab: TabKey;
  onTab: (tab: TabKey) => void;
  basketCount: number;
  onOpenBasket: () => void;
}) {
  return (
    <nav
      aria-label="手機分頁"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="grid h-[62px] grid-cols-5">
        {TABS.map((item) => {
          const Icon = ICONS[item.key];
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onTab(item.key)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[10.5px] transition ${
                active ? 'font-semibold text-forest-700' : 'text-muted'
              }`}
            >
              <Icon className={`h-[21px] w-[21px] ${active ? 'text-forest-700' : 'text-muted'}`} />
              {item.short}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenBasket}
          className="relative flex flex-col items-center justify-center gap-1 text-[10.5px] text-forest-700"
          aria-label={`購物清單，${basketCount} 件`}
        >
          <span className="relative">
            <CartIcon className="h-[21px] w-[21px]" />
            {basketCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 grid h-[15px] min-w-[15px] place-items-center rounded-full bg-forest-600 px-[3px] text-[8.5px] font-bold text-white tabular">
                {basketCount}
              </span>
            )}
          </span>
          購物籃
        </button>
      </div>
    </nav>
  );
}
