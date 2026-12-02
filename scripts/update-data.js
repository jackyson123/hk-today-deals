/**
 * 每日更新資料（保留最近 7 日價格 + 累積優惠目錄）
 * 抓取：消委會格價資訊通 + Jetso Club RSS
 * 輸出：
 *   public/data/history.json  （最近 7 日價格；dealsHistory 累積優惠）
 *   public/data/latest.json   （今日，方便相容）
 *
 * 優惠目錄喺呢度合併：用 fingerprint（sha256(link || title)）做 key，
 * 新 RSS 項目加入 dealsHistory，已過期嘅自動清走，之後由 build-derived.js
 * 整理成前端用嘅靜態檔。成條管線唔再需要 Supabase。
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Parser = require('rss-parser');
const { hkToday, parseDealDates, daysUntil } = require('../lib/dealsCore');

const PRICE_WATCH_URL = 'https://online-price-watch.consumer.org.hk/opw/opendata/pricewatch.json';
const JETSO_RSS = 'https://feeds2.feedburner.com/jetsoclub';
const JETSO_SOURCE = 'Jetso Club 著數俱樂部';
const MAX_DAYS = 7;
/** 冇到期日嘅優惠最多留幾耐（由發佈日起計），避免歷史檔無限變大 */
const MAX_UNDATED_DAYS = 180;
/** 安全上限：點都唔好令 history.json 爆到幾十 MB */
const MAX_DEALS = 2000;

function getHKTDateString(d = new Date()) {
  // 回傳 YYYY-MM-DD（香港時間）
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Hong_Kong' });
}

function fingerprint(link, title) {
  return crypto.createHash('sha256').update(link || title).digest('hex');
}

function clean(value, max = 1000) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** 同 hk-deals 舊 ingest 一樣嘅分類規則，令新舊優惠分類一致 */
function categoryFor(text) {
  const value = String(text || '').toLowerCase();
  if (/餐廳|美食|咖啡|飲品|食|餐飲|food|restaurant|dining/.test(value)) return '飲食';
  if (/超市|百貨|零售|購物|商店|shop|shopping|retail/.test(value)) return '購物';
  if (/電影|戲院|演唱會|展覽|娛樂|movie|cinema|event/.test(value)) return '娛樂';
  if (/酒店|機票|旅遊|旅行|hotel|flight|travel/.test(value)) return '旅遊';
  if (/交通|港鐵|巴士|渡輪|transport|mtr/.test(value)) return '交通';
  if (/手機|電腦|電子|耳機|phone|computer|electronics/.test(value)) return '電子產品';
  return '生活';
}

function isoOrNull(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** 將 Jetso Club RSS 項目轉成統一嘅優惠記錄 */
function toDealRecord(item, nowIso = new Date().toISOString()) {
  const title = clean(item.title);
  const link = String(item.link || '').trim();
  if (!title || !/^https?:\/\//i.test(link)) return null;
  const published = isoOrNull(item.pubDate || item.isoDate);
  const content = clean(item.content, 300);
  return {
    id: fingerprint(link, title),
    title,
    merchant: JETSO_SOURCE,
    category: categoryFor(`${title} ${content}`),
    description: content || null,
    discount_percent: null,
    area: '全香港',
    starts_at: published,
    expires_at: null,
    deal_url: link,
    source_url: JETSO_RSS,
    source_name: JETSO_SOURCE,
    updated_at: published || nowIso,
  };
}

function dealKey(deal) {
  return fingerprint(deal.deal_url || deal.source_url || '', deal.title || '');
}

/**
 * 合併新舊優惠：同一個 fingerprint 只留一條。
 * 保留最早見到嘅發佈日、最新嘅更新時間；新資料有較新時間就採用新標題／分類。
 */
function mergeDeals(existing, incoming) {
  const map = new Map();
  for (const deal of existing || []) {
    if (!deal || !deal.title) continue;
    map.set(dealKey(deal), { ...deal, id: dealKey(deal) });
  }
  let added = 0;
  for (const deal of incoming || []) {
    if (!deal || !deal.title) continue;
    const key = dealKey(deal);
    const prev = map.get(key);
    if (!prev) {
      map.set(key, { ...deal, id: key });
      added += 1;
      continue;
    }
    const prevUpdated = prev.updated_at || '';
    const nextUpdated = deal.updated_at || '';
    const fresher = nextUpdated > prevUpdated;
    map.set(key, {
      ...prev,
      ...(fresher ? { title: deal.title, category: deal.category, description: deal.description } : {}),
      starts_at: prev.starts_at && deal.starts_at ? (prev.starts_at < deal.starts_at ? prev.starts_at : deal.starts_at) : prev.starts_at || deal.starts_at,
      updated_at: fresher ? nextUpdated : prevUpdated,
      id: key,
    });
  }
  return { deals: [...map.values()], added };
}

/** 清走已過期（endsOn 早過今日）同埋太舊嘅無日期優惠 */
function pruneDeals(deals, today = hkToday()) {
  const kept = [];
  let expired = 0;
  let stale = 0;
  for (const deal of deals || []) {
    if (!deal || !deal.title) continue;
    const parsedEnd = parseDealDates(deal.title, today).endsOn;
    const endsOn = deal.expires_at ? String(deal.expires_at).slice(0, 10) : parsedEnd;
    if (endsOn) {
      if (daysUntil(endsOn, today) < 0) {
        expired += 1;
        continue;
      }
      kept.push(deal);
      continue;
    }
    const seen = isoOrNull(deal.starts_at);
    if (seen && daysUntil(seen.slice(0, 10), today) < -MAX_UNDATED_DAYS) {
      stale += 1;
      continue;
    }
    kept.push(deal);
  }
  const trimmed = kept
    .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''))
    .slice(0, MAX_DEALS);
  return { deals: trimmed, expired, stale };
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'HK-Today-Deals/1.0' },
  });
  if (!res.ok) throw new Error(`Fetch failed: ${url} ${res.status}`);
  return res.json();
}

async function fetchJetso() {
  const parser = new Parser({
    timeout: 15000,
    headers: { 'User-Agent': 'HK-Today-Deals/1.0' },
  });
  try {
    const feed = await parser.parseURL(JETSO_RSS);
    return (feed.items || []).slice(0, 50).map((item) => ({
      title: item.title || '',
      link: item.link || '',
      pubDate: item.pubDate || item.isoDate || '',
      content: (item.contentSnippet || item.content || '').slice(0, 300),
    }));
  } catch (err) {
    console.warn('Jetso RSS error:', err.message);
    return [];
  }
}

async function main() {
  console.log('開始更新資料（保留最近 7 日價格 + 累積優惠）...');

  const todayIso = getHKTDateString();
  const nowIso = new Date().toISOString();
  console.log(`今日（HKT）：${todayIso}`);

  // 1. 格價資訊通
  let priceWatch = [];
  try {
    const raw = await fetchJson(PRICE_WATCH_URL);
    priceWatch = (Array.isArray(raw) ? raw : []).slice(0, 3000).map((p) => ({
      code: p.code,
      brand: p.brand?.['zh-Hant'] || p.brand?.en || '',
      name: p.name?.['zh-Hant'] || p.name?.en || '',
      category: p.cat1Name?.['zh-Hant'] || p.cat1Name?.en || '',
      prices: (p.prices || []).map((pr) => ({
        store: pr.supermarketCode,
        price: pr.price,
      })),
      offers: (p.offers || []).map((o) => ({
        store: o.supermarketCode,
        text: o['zh-Hant'] || o.en || '',
      })),
    }));
    console.log(`格價資訊通：${priceWatch.length} 件貨品`);
  } catch (err) {
    console.error('格價資訊通錯誤:', err.message);
  }

  // 2. Jetso Club
  const jetso = await fetchJetso();
  console.log(`Jetso Club：${jetso.length} 則優惠`);

  // 3. 今日資料
  const todayData = {
    date: todayIso,
    updatedAt: nowIso,
    updatedAtHKT: new Date().toLocaleString('zh-HK', { timeZone: 'Asia/Hong_Kong' }),
    priceWatchCount: priceWatch.length,
    jetsoCount: jetso.length,
    priceWatch,
    jetso,
  };

  // 4. 讀取現有 history，合併，只保留最近 7 日價格
  const dataDir = path.join(__dirname, '..', 'public', 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const historyPath = path.join(dataDir, 'history.json');
  const latestPath = path.join(dataDir, 'latest.json');

  let days = [];
  let dealsHistory = [];
  if (fs.existsSync(historyPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
      days = Array.isArray(existing.days) ? existing.days : [];
      dealsHistory = Array.isArray(existing.dealsHistory) ? existing.dealsHistory : [];
    } catch (e) {
      console.warn('讀取 history.json 失敗，重新開始');
    }
  }

  // 5. 合併優惠、清走過期
  const incoming = jetso.map((item) => toDealRecord(item, nowIso)).filter(Boolean);
  const merged = mergeDeals(dealsHistory, incoming);
  const pruned = pruneDeals(merged.deals);
  dealsHistory = pruned.deals;
  console.log(
    `優惠目錄：${dealsHistory.length} 則（新增 ${merged.added}、清走過期 ${pruned.expired}、太舊 ${pruned.stale}）`
  );

  // 移除同日舊價格，再加入今日
  days = days.filter((d) => d.date !== todayIso);
  days.unshift(todayData);

  // 只保留最近 MAX_DAYS 日（按日期排序）
  days.sort((a, b) => (a.date < b.date ? 1 : -1)); // 新 → 舊
  days = days.slice(0, MAX_DAYS);

  const history = {
    updatedAt: nowIso,
    updatedAtHKT: new Date().toLocaleString('zh-HK', { timeZone: 'Asia/Hong_Kong' }),
    dealsHistory,
    days,
  };

  fs.writeFileSync(historyPath, JSON.stringify(history), 'utf8'); // 唔 indent 以慳位
  fs.writeFileSync(latestPath, JSON.stringify(todayData, null, 2), 'utf8');

  console.log(`已寫入 history.json（${days.length} 日價格、${dealsHistory.length} 則優惠）同 latest.json`);
  console.log(`日期：${days.map((d) => d.date).join(', ')}`);
  console.log(`更新時間：${todayData.updatedAtHKT}`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = {
  fingerprint,
  categoryFor,
  toDealRecord,
  mergeDeals,
  pruneDeals,
  dealKey,
};
