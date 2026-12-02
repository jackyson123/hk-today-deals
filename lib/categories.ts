export interface CategoryMeta {
  emoji: string;
  from: string;
  to: string;
}

const META: Record<string, CategoryMeta> = {
  麵包蛋糕: { emoji: '🍞', from: '#FDF0D8', to: '#F6DFB2' },
  奶類及乳製品: { emoji: '🥛', from: '#E8F3FB', to: '#CFE6F7' },
  糖果: { emoji: '🍪', from: '#FBEDE6', to: '#F6DACE' },
  米: { emoji: '🍚', from: '#F7F1DE', to: '#EBDFC0' },
  粉麵: { emoji: '🍜', from: '#FDEFE3', to: '#F8DCC4' },
  飲品: { emoji: '🧃', from: '#E7F4F2', to: '#CBE9E2' },
  奶粉: { emoji: '🍼', from: '#FBEAF2', to: '#F5D3E3' },
  個人護理: { emoji: '🧴', from: '#EAF1F7', to: '#D3E3F1' },
  家居用品: { emoji: '🧻', from: '#EEF0F6', to: '#DCE0EC' },
  酒類: { emoji: '🍷', from: '#F2EBF6', to: '#E1D2ED' },
};

const FALLBACK: CategoryMeta = { emoji: '🛒', from: '#F1EFE6', to: '#E4E0D1' };

/** 分類名可能係「麵包蛋糕 / 穀類早餐 / 麵包醬」，用第一段對應 */
export function categoryMeta(category: string): CategoryMeta {
  const key = Object.keys(META).find((k) => category.startsWith(k));
  return key ? META[key] : FALLBACK;
}

export function categoryShort(category: string): string {
  return category.split(' / ')[0] || category;
}
