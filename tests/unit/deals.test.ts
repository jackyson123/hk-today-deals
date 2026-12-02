import { describe, expect, it } from 'vitest';
import {
  biggestSpreads,
  lowestPrice,
  priceChange,
  priceDrops,
  productSeries,
  spreadOf,
} from '@/lib/deals';
import { formatCents, formatDateLabel, formatPercent, formatUpdatedTime } from '@/lib/format';
import type { PriceHistory } from '@/lib/types';
import { PRODUCTS } from '../fixtures';

const HISTORY: PriceHistory = {
  dates: ['2026-12-02', '2026-12-01', '2026-11-30'],
  prev: {
    P1: [
      { store: 'PARKNSHOP', cents: 1690 },
      { store: 'WELLCOME', cents: 1450 },
      { store: 'JASONS', cents: 1350 },
    ],
  },
  series: {
    P1: [
      { dayIndex: 0, cents: 1350, store: 'JASONS' },
      { dayIndex: 1, cents: 1450, store: 'PARKNSHOP' },
      { dayIndex: 2, cents: 1500, store: 'PARKNSHOP' },
    ],
    P2: [
      { dayIndex: 0, cents: 1000, store: 'WELLCOME' },
      { dayIndex: 1, cents: 1000, store: 'WELLCOME' },
      { dayIndex: 2, cents: 1200, store: 'WELLCOME' },
    ],
  },
};

describe('lowestPrice / spreadOf', () => {
  it('搵到最低價同超市', () => {
    expect(lowestPrice(PRODUCTS[0])).toEqual({ store: 'JASONS', cents: 1350 });
  });

  it('計出跨超市差價（金額同百分比）', () => {
    const spread = spreadOf(PRODUCTS[0]);
    expect(spread).toMatchObject({
      minCents: 1350,
      maxCents: 1590,
      minStore: 'JASONS',
      maxStore: 'PARKNSHOP',
      spreadCents: 240,
      storeCount: 3,
    });
    expect(spread!.spreadPct).toBeCloseTo((240 / 1350) * 100, 5);
  });

  it('同價或只有一間超市就冇差價', () => {
    const single = { ...PRODUCTS[0], prices: [{ store: 'PARKNSHOP', cents: 1590 }] };
    expect(spreadOf(single)).toBeNull();
    const same = {
      ...PRODUCTS[0],
      prices: [
        { store: 'PARKNSHOP', cents: 1590 },
        { store: 'WELLCOME', cents: 1590 },
      ],
    };
    expect(spreadOf(same)).toBeNull();
  });
});

describe('biggestSpreads', () => {
  it('按百分比排序，可切換按金額', () => {
    const byPct = biggestSpreads(PRODUCTS, 3, 'pct');
    expect(byPct[0].spreadPct).toBeGreaterThanOrEqual(byPct[1].spreadPct);

    const byAmount = biggestSpreads(PRODUCTS, 3, 'amount');
    expect(byAmount[0].spreadCents).toBeGreaterThanOrEqual(byAmount[1].spreadCents);
    expect(byAmount[0].product.code).toBe('P5'); // 香米差 $10
  });
});

describe('priceDrops', () => {
  it('對比昨日最低價，計出跌幅同 7 日低位', () => {
    const drops = priceDrops(PRODUCTS, HISTORY);
    const milk = drops.find((d) => d.product.code === 'P1');
    expect(milk).toMatchObject({
      basis: 'yesterday',
      fromCents: 1450,
      toCents: 1350,
      dropCents: 100,
      sevenDayLow: true,
    });
    expect(milk!.dropPct).toBeCloseTo((100 / 1450) * 100, 5);
  });

  it('昨日冇變但低過 7 日高位時，用 7 日高位做基準', () => {
    const drops = priceDrops(PRODUCTS, HISTORY);
    const bread = drops.find((d) => d.product.code === 'P2');
    expect(bread).toMatchObject({
      basis: 'weekHigh',
      fromCents: 1200,
      toCents: 1000,
      dropCents: 200,
      sevenDayLow: true,
    });
  });

  it('冇跌價（亦冇 7 日高位回落）嘅貨品唔會出現', () => {
    const drops = priceDrops(PRODUCTS, HISTORY);
    expect(drops.find((d) => d.product.code === 'P5')).toBeUndefined();
  });

  it('冇 history 就回空陣列', () => {
    expect(priceDrops(PRODUCTS, null)).toEqual([]);
  });
});

describe('productSeries / priceChange', () => {
  it('走勢由舊到新，缺資料為 null', () => {
    expect(productSeries(PRODUCTS[0], HISTORY)).toEqual([1500, 1450, 1350]);
    expect(productSeries(PRODUCTS[4], HISTORY)).toEqual([null, null, null]);
  });

  it('計出每間超市同昨日比較嘅變動', () => {
    expect(priceChange('P1', 'PARKNSHOP', 1590, HISTORY)).toBe(-100);
    expect(priceChange('P1', 'JASONS', 1350, HISTORY)).toBeNull();
    expect(priceChange('P1', 'PARKNSHOP', 1590, null)).toBeNull();
  });
});

describe('format', () => {
  it('金額同百分比', () => {
    expect(formatCents(1090)).toBe('10.90');
    expect(formatCents(119000)).toBe('1,190.00');
    expect(formatPercent(17.777, 1)).toBe('17.8%');
  });

  it('香港時間日期同更新時間', () => {
    expect(formatDateLabel('2026-12-02')).toBe('12月2日');
    expect(formatUpdatedTime('2/12/2026 上午6:02:12')).toBe('06:02');
    expect(formatUpdatedTime('2/12/2026 下午6:02:12')).toBe('18:02');
  });
});
