import type { PriceHistory, Product } from './types';

export interface PricePoint {
  store: string;
  cents: number;
}

export function lowestPrice(product: Product): PricePoint | null {
  if (!product.prices.length) return null;
  return product.prices.reduce((best, cur) => (cur.cents < best.cents ? cur : best));
}

export function highestPrice(product: Product): PricePoint | null {
  if (!product.prices.length) return null;
  return product.prices.reduce((best, cur) => (cur.cents > best.cents ? cur : best));
}

export interface SpreadRow {
  product: Product;
  minCents: number;
  maxCents: number;
  minStore: string;
  maxStore: string;
  spreadCents: number;
  spreadPct: number;
  storeCount: number;
}

export function spreadOf(product: Product): SpreadRow | null {
  if (product.prices.length < 2) return null;
  const min = lowestPrice(product);
  const max = highestPrice(product);
  if (!min || !max || min.cents <= 0) return null;
  if (max.cents <= min.cents) return null;

  return {
    product,
    minCents: min.cents,
    maxCents: max.cents,
    minStore: min.store,
    maxStore: max.store,
    spreadCents: max.cents - min.cents,
    spreadPct: ((max.cents - min.cents) / min.cents) * 100,
    storeCount: product.prices.length,
  };
}

export function biggestSpreads(
  products: Product[],
  limit = 30,
  mode: 'pct' | 'amount' = 'pct'
): SpreadRow[] {
  const rows: SpreadRow[] = [];
  for (const product of products) {
    const row = spreadOf(product);
    if (row) rows.push(row);
  }
  rows.sort((a, b) =>
    mode === 'pct' ? b.spreadPct - a.spreadPct : b.spreadCents - a.spreadCents
  );
  return rows.slice(0, limit);
}

/** 由 history 取某貨品近 7 日最低價（舊 → 新，缺資料為 null） */
export function productSeries(product: Product, history: PriceHistory | null): (number | null)[] {
  if (!history) return [];
  const points = history.series[product.code] || [];
  const total = history.dates.length || 0;
  if (!total) return [];
  const out: (number | null)[] = new Array(total).fill(null);
  for (const point of points) {
    // dayIndex 0 = 最新；輸出用舊 → 新
    const idx = total - 1 - point.dayIndex;
    if (idx >= 0 && idx < total) out[idx] = point.cents;
  }
  return out;
}

export interface DropRow {
  product: Product;
  /** 對比基準：昨日，或者 7 日內高位 */
  basis: 'yesterday' | 'weekHigh';
  fromCents: number;
  toCents: number;
  dropCents: number;
  dropPct: number;
  fromStore: string;
  toStore: string;
  sevenDayLow: boolean;
  series: (number | null)[];
}

/**
 * 今日跌價：
 *   1. 先對比昨日最低價（history.series dayIndex 0 / 1，冇就用 history.prev）。
 *   2. 如果同昨日一樣（消委會數據每朝更新，有時隔日先見變動），
 *      就列出「由 7 日高位回落」嘅貨品，畀用家知道而家係唔係低位。
 */
export function priceDrops(products: Product[], history: PriceHistory | null): DropRow[] {
  if (!history) return [];
  const rows: DropRow[] = [];

  for (const product of products) {
    const today = lowestPrice(product);
    if (!today) continue;

    const points = history.series[product.code] || [];
    const todayPoint = points.find((p) => p.dayIndex === 0);
    const yesterdayPoint = points.find((p) => p.dayIndex === 1);

    let yesterdayCents: number | null = null;
    let yesterdayStore = '';
    if (yesterdayPoint) {
      yesterdayCents = yesterdayPoint.cents;
      yesterdayStore = yesterdayPoint.store;
    } else {
      const prevRows = history.prev[product.code];
      if (prevRows && prevRows.length) {
        const cheapest = prevRows.reduce((best, cur) => (cur.cents < best.cents ? cur : best));
        yesterdayCents = cheapest.cents;
        yesterdayStore = cheapest.store;
      }
    }

    const series = productSeries(product, history);
    const known = series.filter((v): v is number => v != null);
    const sevenDayLow = known.length > 1 && today.cents <= Math.min(...known);

    const previousDays = points.filter((p) => p.dayIndex >= 1);
    const weekHigh = previousDays.length
      ? previousDays.reduce((best, cur) => (cur.cents > best.cents ? cur : best))
      : null;

    let basis: DropRow['basis'] | null = null;
    let fromCents: number | null = null;
    let fromStore = yesterdayStore;

    if (yesterdayCents != null && yesterdayCents > today.cents) {
      basis = 'yesterday';
      fromCents = yesterdayCents;
    } else if (weekHigh && weekHigh.cents > today.cents) {
      basis = 'weekHigh';
      fromCents = weekHigh.cents;
      fromStore = weekHigh.store;
    }

    if (basis == null || fromCents == null) continue;

    rows.push({
      product,
      basis,
      fromCents,
      toCents: today.cents,
      dropCents: fromCents - today.cents,
      dropPct: ((fromCents - today.cents) / fromCents) * 100,
      fromStore: fromStore || (todayPoint?.store ?? today.store),
      toStore: today.store,
      sevenDayLow,
      series,
    });
  }

  rows.sort((a, b) => b.dropPct - a.dropPct || b.dropCents - a.dropCents);
  return rows;
}

/** 價格變動：今日 vs 昨日（每間超市） */
export function priceChange(
  code: string,
  store: string,
  todayCents: number,
  history: PriceHistory | null
): number | null {
  if (!history) return null;
  const prevRows = history.prev[code];
  if (!prevRows) return null;
  const prev = prevRows.find((row) => row.store === store);
  if (!prev) return null;
  const diff = todayCents - prev.cents;
  if (Math.abs(diff) < 1) return null;
  return diff;
}
