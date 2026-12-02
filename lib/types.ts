export interface StorePrice {
  store: string;
  cents: number;
}

export interface ProductOffer {
  store: string;
  text: string;
}

export interface Product {
  code: string;
  brand: string;
  name: string;
  category: string;
  prices: StorePrice[];
  offers: ProductOffer[];
}

export interface Dataset {
  date: string;
  updatedAt: string;
  updatedAtHKT: string;
  stores: string[];
  categories: string[];
  products: Product[];
}

export interface DayPoint {
  dayIndex: number;
  cents: number;
  store: string;
}

export interface PriceHistory {
  dates: string[];
  prev: Record<string, StorePrice[]>;
  series: Record<string, DayPoint[]>;
}

export interface JetsoItem {
  title: string;
  link: string;
  pubDate: string;
  content: string;
}
