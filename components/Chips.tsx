'use client';

import { categoryMeta, categoryShort } from '@/lib/categories';
import { storeMeta } from '@/lib/stores';

interface CategoryChipsProps {
  categories: string[];
  active: string | null;
  onChange: (category: string | null) => void;
}

export function CategoryChips({ categories, active, onChange }: CategoryChipsProps) {
  return (
    <div
      className="no-scrollbar -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 md:mt-5"
      role="group"
      aria-label="貨品分類"
    >
      <button
        type="button"
        onClick={() => onChange(null)}
        aria-pressed={active === null}
        className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13px] transition ${
          active === null
            ? 'border-forest-700 bg-forest-700 font-semibold text-white shadow-sm'
            : 'border-line bg-white/80 text-ink hover:border-forest-200 hover:bg-white'
        }`}
      >
        <span className="text-[15px]">🧺</span>
        全部分類
      </button>
      {categories.map((category) => {
        const meta = categoryMeta(category);
        const isActive = active === category;
        return (
          <button
            key={category}
            type="button"
            onClick={() => onChange(isActive ? null : category)}
            aria-pressed={isActive}
            className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] transition ${
              isActive
                ? 'border-forest-700 bg-forest-700 font-semibold text-white shadow-sm'
                : 'border-line bg-white/80 text-ink hover:border-forest-200 hover:bg-white'
            }`}
          >
            <span className="text-[15px]">{meta.emoji}</span>
            {categoryShort(category)}
          </button>
        );
      })}
    </div>
  );
}

interface StoreChipsProps {
  stores: string[];
  active: string | null;
  onChange: (store: string | null) => void;
}

export function StoreChips({ stores, active, onChange }: StoreChipsProps) {
  return (
    <div
      className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5"
      role="group"
      aria-label="超市篩選"
    >
      <button
        type="button"
        onClick={() => onChange(null)}
        aria-pressed={active === null}
        className={`h-8 shrink-0 rounded-full border px-3 text-[12px] transition ${
          active === null
            ? 'border-forest-300 bg-forest-50 font-semibold text-forest-700'
            : 'border-line bg-white/70 text-muted hover:text-ink'
        }`}
      >
        全部超市
      </button>
      {stores.map((store) => {
        const meta = storeMeta(store);
        const isActive = active === store;
        return (
          <button
            key={store}
            type="button"
            onClick={() => onChange(isActive ? null : store)}
            aria-pressed={isActive}
            className={`flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] transition ${
              isActive
                ? 'border-forest-300 bg-forest-50 font-semibold text-forest-700'
                : 'border-line bg-white/70 text-muted hover:text-ink'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
            {meta.name}
          </button>
        );
      })}
    </div>
  );
}
