import type { Product } from '@/lib/types';

export const STORE_ORDER = ['PARKNSHOP', 'WELLCOME', 'JASONS', 'AEON'];

export const PRODUCTS: Product[] = [
  {
    code: 'P1',
    brand: '維他',
    name: '維他全脂牛奶 1公升',
    category: '奶類及乳製品 / 大豆製品 / 蛋類',
    prices: [
      { store: 'PARKNSHOP', cents: 1590 },
      { store: 'WELLCOME', cents: 1450 },
      { store: 'JASONS', cents: 1350 },
    ],
    offers: [],
  },
  {
    code: 'P2',
    brand: '嘉頓',
    name: '切皮三文治方包 6片',
    category: '麵包蛋糕 / 穀類早餐 / 麵包醬',
    prices: [
      { store: 'PARKNSHOP', cents: 1200 },
      { store: 'WELLCOME', cents: 1000 },
    ],
    offers: [],
  },
  {
    code: 'P3',
    brand: '農場',
    name: '農場鮮雞蛋（大）10隻裝',
    category: '奶類及乳製品 / 大豆製品 / 蛋類',
    prices: [
      { store: 'PARKNSHOP', cents: 2150 },
      { store: 'WELLCOME', cents: 2290 },
    ],
    offers: [],
  },
  {
    code: 'P4',
    brand: 'Tempo',
    name: 'Tempo 紙手巾 3包',
    category: '家居用品 / 寵物食品及用品',
    prices: [
      { store: 'PARKNSHOP', cents: 1050 },
      { store: 'WELLCOME', cents: 1000 },
    ],
    offers: [
      { store: 'WELLCOME', text: '買2件$18.00' },
      { store: 'PARKNSHOP', text: '買2件慳$4.00' },
    ],
  },
  {
    code: 'P5',
    brand: '金象',
    name: '金象泰國香米 5公斤',
    category: '米 / 食油 / 罐頭 / 蔬果 / 肉類',
    prices: [
      { store: 'PARKNSHOP', cents: 11900 },
      { store: 'AEON', cents: 10900 },
    ],
    offers: [],
  },
];

export function productMap(products: Product[] = PRODUCTS): Map<string, Product> {
  return new Map(products.map((p) => [p.code, p]));
}
