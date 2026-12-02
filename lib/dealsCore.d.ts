/** 型別宣告：lib/dealsCore.js（同一份邏輯俾 build script 同前端共用） */

export interface RawDeal {
  id: string;
  title: string;
  merchant?: string | null;
  category?: string | null;
  description?: string | null;
  discount_percent?: number | null;
  area?: string | null;
  starts_at?: string | null;
  expires_at?: string | null;
  deal_url?: string | null;
  source_url?: string | null;
  source_name?: string | null;
  updated_at?: string | null;
}

export type CatalogSort = 'fresh' | 'ending' | 'discount';

export interface CatalogDeal {
  id: string;
  /** 顯示用商戶名（'' = 標題冇商戶） */
  merchant: string;
  /** 用嚟做商戶篩選（一個優惠可能同時屬於幾間商戶） */
  merchants: string[];
  /** 已拆走「商戶：」同結尾日期嘅標題 */
  title: string;
  rawTitle: string;
  category: string;
  area: string;
  /** 到期日（yyyy-mm-dd，香港時間） */
  endsOn: string | null;
  /** 由今日起計仲有幾多日（0 = 今日最後） */
  daysLeft: number | null;
  /** 週期性優惠，例如「逢星期二」 */
  recurring: string | null;
  /** 卡片上嘅重點標籤，例如「買1送1」「3件88折」「$99起」 */
  highlight: string | null;
  discountPercent: number | null;
  url: string;
  source: string;
  updatedAt: string;
  /** 後備模式（Jetso Club RSS）先有嘅摘要 */
  summary?: string;
}

export interface HkToday {
  year: number;
  month: number;
  day: number;
  /** yyyy-mm-dd */
  iso: string;
}

export interface ParsedDates {
  endsOn: string | null;
  startsOn: string | null;
  recurring: string | null;
}

export interface CatalogResult {
  /** 未過期、有得用嘅優惠（已按最新排好） */
  deals: CatalogDeal[];
  /** 因為過期而被濾走嘅數量 */
  expiredCount: number;
  /** 資料最後更新時間（最新 updated_at） */
  updatedAt: string;
}

export interface Facet {
  name: string;
  count: number;
}

export interface CatalogStats {
  total: number;
  merchants: number;
  endingSoon: number;
}

export interface JetsoItemInput {
  title: string;
  link: string;
  pubDate: string;
  content: string;
}

export function hkToday(now?: Date): HkToday;
export function daysUntil(isoDate: string, today: HkToday): number;
export function parseDealDates(title: string, today: HkToday): ParsedDates;
export function parseHighlight(title: string): { highlight: string | null; discountPercent: number | null };
export function toCatalogDeal(raw: RawDeal, today?: HkToday): CatalogDeal | null;
export function buildCatalog(raw: RawDeal[], today?: HkToday): CatalogResult;
export function refreshCatalog(deals: CatalogDeal[], today?: HkToday): { deals: CatalogDeal[]; expiredCount: number };
export function catalogFromJetso(items: JetsoItemInput[], today?: HkToday): CatalogDeal[];
export function categoryEmoji(category: string): string;
export function categoryFacets(deals: CatalogDeal[]): Facet[];
export function merchantFacets(deals: CatalogDeal[], limit?: number): Facet[];
export function searchCatalog(deals: CatalogDeal[], query: string): CatalogDeal[];
export function sortCatalog(deals: CatalogDeal[], sort: CatalogSort): CatalogDeal[];
export function catalogStats(deals: CatalogDeal[]): CatalogStats;
export function expiryLabel(deal: CatalogDeal): string | null;
export function updatedLabel(iso: string): string;
