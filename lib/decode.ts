import type { Dataset, JetsoItem, PriceHistory, Product } from './types';

/** 前端收到嘅精簡格式（見 scripts/build-derived.js） */
interface CompactProductPayload {
  date: string;
  updatedAt: string;
  updatedAtHKT: string;
  stores: string[];
  categories: string[];
  brands: string[];
  offerTexts: string[];
  items: [
    string,
    number,
    string,
    number,
    [number, number][],
    [number, number][],
  ][];
}

interface CompactHistoryPayload {
  dates: string[];
  prev: Record<string, [number, number][]>;
  series: Record<string, [number, number, number][]>;
}

export function decodeDataset(raw: CompactProductPayload): Dataset {
  const stores = raw.stores || [];
  const brands = raw.brands || [];
  const categories = raw.categories || [];
  const offerTexts = raw.offerTexts || [];

  const products: Product[] = (raw.items || []).map((item) => {
    const [code, brandIdx, name, catIdx, prices, offers] = item;
    return {
      code,
      brand: brands[brandIdx] || '',
      name,
      category: categories[catIdx] || '',
      prices: (prices || [])
        .map(([storeIdx, cents]) => ({ store: stores[storeIdx], cents }))
        .filter((p) => Boolean(p.store) && Number.isFinite(p.cents)),
      offers: (offers || [])
        .map(([storeIdx, offerIdx]) => ({
          store: stores[storeIdx],
          text: offerTexts[offerIdx] || '',
        }))
        .filter((o) => Boolean(o.store) && Boolean(o.text)),
    };
  });

  return {
    date: raw.date,
    updatedAt: raw.updatedAt,
    updatedAtHKT: raw.updatedAtHKT,
    stores,
    categories,
    products,
  };
}

export function decodeHistory(raw: CompactHistoryPayload): PriceHistory {
  const stores = (raw as unknown as { stores?: string[] }).stores;
  const prev: PriceHistory['prev'] = {};
  for (const [code, rows] of Object.entries(raw.prev || {})) {
    prev[code] = rows.map(([storeIdx, cents]) => ({
      store: stores ? stores[storeIdx] : String(storeIdx),
      cents,
    }));
  }

  const series: PriceHistory['series'] = {};
  for (const [code, rows] of Object.entries(raw.series || {})) {
    series[code] = rows.map(([dayIndex, cents, storeIdx]) => ({
      dayIndex,
      cents,
      store: stores ? stores[storeIdx] : String(storeIdx),
    }));
  }

  return { dates: raw.dates || [], prev, series };
}

export function decodeJetso(raw: { items?: JetsoItem[] }): JetsoItem[] {
  return raw.items || [];
}
