/**
 * 綜合優惠目錄（靜態版）
 *
 * 拆商戶／到期日／優惠重點嘅核心邏輯放咗喺 `lib/dealsCore.js`，因為同一份邏輯
 * 亦要用喺 Node 嘅資料管線（`scripts/update-data.js`、`scripts/build-derived.js`），
 * 確保 build 出嚟同前端顯示一致。呢個檔案只係型別同 re-export 嘅門口，
 * 前端其餘部分照舊 `import ... from '@/lib/dealsCatalog'`。
 *
 * 資料來源已經改為 build 時產生嘅 `public/data/derived/jetso.json`，唔再連 Supabase。
 */

export {
  hkToday,
  daysUntil,
  parseDealDates,
  parseHighlight,
  toCatalogDeal,
  buildCatalog,
  refreshCatalog,
  catalogFromJetso,
  categoryEmoji,
  categoryFacets,
  merchantFacets,
  searchCatalog,
  sortCatalog,
  catalogStats,
  expiryLabel,
  updatedLabel,
} from './dealsCore';

export type {
  RawDeal,
  CatalogDeal,
  CatalogResult,
  CatalogSort,
  CatalogStats,
  Facet,
  HkToday,
  ParsedDates,
} from './dealsCore';
