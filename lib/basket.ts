import { costForQuantity } from './offers';
import type { Product } from './types';

export interface BasketEntry {
  code: string;
  qty: number;
}

export interface BasketLine {
  code: string;
  product: Product;
  qty: number;
  /** 揀選嘅超市（該貨品最平嗰間，已計多件優惠） */
  store: string;
  unitCents: number;
  costCents: number;
  savedCents: number;
  offerText: string | null;
  /** 呢件貨嘅最低單價（未計優惠），用嚟比較 */
  lowestUnitCents: number;
}

export interface StoreTotal {
  store: string;
  totalCents: number;
  covered: number;
  missing: number;
  complete: boolean;
}

export interface BasketSummary {
  lines: BasketLine[];
  itemCount: number;
  unitCount: number;
  /** 分開買（每件揀最平）總額 */
  splitTotalCents: number;
  /** 各超市如果一次過買齊嘅總額（缺貨會標記） */
  storeTotals: StoreTotal[];
  /** 最平而又齊貨嘅單一超市 */
  bestSingle: StoreTotal | null;
  /** 分開買相對最平單一超市嘅節省 */
  savingsCents: number;
  savingsPct: number;
  storesUsed: number;
  offerSavingCents: number;
}

function priceAt(product: Product, store: string): number | null {
  const row = product.prices.find((p) => p.store === store);
  return row ? row.cents : null;
}

function offerAt(product: Product, store: string): string | null {
  const row = product.offers.find((o) => o.store === store);
  return row ? row.text : null;
}

/**
 * 每件貨揀最抵嘅超市：以「實際付款總額（已計多件優惠）」比較，
 * 同價就以單價較低者優先，再同價就按傳入嘅超市次序。
 */
export function cheapestLine(
  product: Product,
  qty: number,
  storeOrder: string[] = []
): BasketLine | null {
  if (!product || product.prices.length === 0 || qty <= 0) return null;

  const fallbackOrder = product.prices.map((p) => p.store);
  const rank = (store: string) => {
    const idx = storeOrder.indexOf(store);
    return idx >= 0 ? idx : fallbackOrder.indexOf(store) + 100;
  };

  let best: BasketLine | null = null;

  for (const price of product.prices) {
    const offerText = offerAt(product, price.store);
    const cost = costForQuantity(price.cents, qty, offerText);
    const candidate: BasketLine = {
      code: product.code,
      product,
      qty,
      store: price.store,
      unitCents: price.cents,
      costCents: cost.totalCents,
      savedCents: cost.savedCents,
      offerText: cost.applied ? offerText : null,
      lowestUnitCents: Math.min(...product.prices.map((p) => p.cents)),
    };

    if (
      !best ||
      candidate.costCents < best.costCents ||
      (candidate.costCents === best.costCents && rank(candidate.store) < rank(best.store))
    ) {
      best = candidate;
    }
  }

  return best;
}

export function summarizeBasket(
  entries: BasketEntry[],
  products: Map<string, Product>,
  storeOrder: string[] = []
): BasketSummary {
  const lines: BasketLine[] = [];
  const unitCount = entries.reduce((sum, entry) => sum + Math.max(0, entry.qty), 0);

  for (const entry of entries) {
    const product = products.get(entry.code);
    if (!product) continue;
    const line = cheapestLine(product, entry.qty, storeOrder);
    if (line) lines.push(line);
  }

  const splitTotalCents = lines.reduce((sum, line) => sum + line.costCents, 0);
  const offerSavingCents = lines.reduce((sum, line) => sum + line.savedCents, 0);

  const storeTotals: StoreTotal[] = storeOrder.map((store) => {
    let total = 0;
    let covered = 0;
    let missing = 0;
    for (const line of lines) {
      const price = priceAt(line.product, store);
      if (price == null) {
        missing += 1;
        continue;
      }
      covered += 1;
      total += costForQuantity(price, line.qty, offerAt(line.product, store)).totalCents;
    }
    return {
      store,
      totalCents: total,
      covered,
      missing,
      complete: missing === 0 && covered > 0,
    };
  });

  const completeTotals = storeTotals.filter((s) => s.complete);
  const bestSingle = completeTotals.length
    ? completeTotals.reduce((best, cur) => (cur.totalCents < best.totalCents ? cur : best))
    : null;

  const savingsCents = bestSingle ? Math.max(0, bestSingle.totalCents - splitTotalCents) : 0;
  const savingsPct =
    bestSingle && bestSingle.totalCents > 0
      ? (savingsCents / bestSingle.totalCents) * 100
      : 0;

  return {
    lines,
    itemCount: lines.length,
    unitCount,
    splitTotalCents,
    // 齊貨嘅超市排先（可以直接比較總額），之後按覆蓋件數
    storeTotals: [...storeTotals].sort((a, b) => {
      if (a.complete !== b.complete) return a.complete ? -1 : 1;
      if (a.covered !== b.covered) return b.covered - a.covered;
      return a.totalCents - b.totalCents;
    }),
    bestSingle,
    savingsCents,
    savingsPct,
    storesUsed: new Set(lines.map((line) => line.store)).size,
    offerSavingCents,
  };
}

/** 示範購物籃：揀幾件多超市有貨嘅日用品，方便一撳就見到效果 */
const DEMO_KEYWORDS = [
  '牛奶',
  '雞蛋',
  '米',
  '紙巾',
  '可樂',
  '餅乾',
  '牙膏',
  '洗衣',
];

export function buildDemoBasket(products: Product[], maxItems = 7): BasketEntry[] {
  const chosen: BasketEntry[] = [];
  const used = new Set<string>();

  for (const keyword of DEMO_KEYWORDS) {
    if (chosen.length >= maxItems) break;
    const candidates = products
      .filter(
        (p) =>
          !used.has(p.code) &&
          p.prices.length >= 3 &&
          p.name.includes(keyword) &&
          !p.name.includes('狗') &&
          !p.name.includes('貓')
      )
      .sort((a, b) => b.prices.length - a.prices.length || a.name.length - b.name.length);

    const pick = candidates[0];
    if (pick) {
      used.add(pick.code);
      chosen.push({ code: pick.code, qty: 1 });
    }
  }

  if (chosen.length < 3) {
    const fallback = products
      .filter((p) => p.prices.length >= 3 && !used.has(p.code))
      .sort((a, b) => b.prices.length - a.prices.length)
      .slice(0, maxItems - chosen.length);
    for (const product of fallback) {
      used.add(product.code);
      chosen.push({ code: product.code, qty: 1 });
    }
  }

  return chosen;
}
