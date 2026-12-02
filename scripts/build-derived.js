/**
 * 由 public/data/{latest,history}.json 產生前端用嘅精簡檔案。
 *
 * 原始資料（由 scripts/update-data.js 同 GitHub Actions 每日寫入）保持不變；
 * 呢度只係將同一份資料壓縮成較細嘅 payload：
 *   public/data/derived/products.json  — 今日貨品 + 每間超市價格 + 優惠
 *   public/data/derived/history.json   — 各貨品近 7 日最低價 + 昨日各超市價格
 *
 * 每次 build 前自動執行（npm run build 之前嘅 prebuild）。
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'public', 'data');
const OUT_DIR = path.join(DATA_DIR, 'derived');

// 顯示次序同消委會「格價資訊通」代號對應
const STORE_ORDER = [
  'PARKNSHOP',
  'WELLCOME',
  'JASONS',
  'AEON',
  'WATSONS',
  'MANNINGS',
  'DCHFOOD',
  'LUNGFUNG',
  'SASA',
];

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function toCents(value) {
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

function main() {
  const latestPath = path.join(DATA_DIR, 'latest.json');
  const historyPath = path.join(DATA_DIR, 'history.json');

  if (!fs.existsSync(latestPath) && !fs.existsSync(historyPath)) {
    console.error('找唔到 public/data/latest.json 或 history.json');
    process.exit(1);
  }

  const latest = fs.existsSync(latestPath) ? readJson(latestPath) : null;
  const history = fs.existsSync(historyPath) ? readJson(historyPath) : { days: [] };
  const days = Array.isArray(history.days) ? history.days : [];

  // 今日：優先 latest.json，其次 history 最新一日
  let today = latest;
  if (!today || !Array.isArray(today.priceWatch) || today.priceWatch.length === 0) {
    today = days[0];
  }
  if (!today || !Array.isArray(today.priceWatch)) {
    console.error('資料格式唔啱：搵唔到 priceWatch 陣列');
    process.exit(1);
  }

  const todayDate = today.date || days[0]?.date || new Date().toISOString().slice(0, 10);

  // 其餘日子（新 → 舊），用嚟計走勢
  const pastDays = days.filter((d) => d.date !== todayDate);
  const yesterday = days.find((d) => d.date < todayDate) || pastDays[0] || null;

  // ---- 超市 ----
  const storeSet = new Set();
  for (const p of today.priceWatch) {
    for (const pr of p.prices || []) if (pr.store) storeSet.add(pr.store);
    for (const o of p.offers || []) if (o.store) storeSet.add(o.store);
  }
  const stores = [
    ...STORE_ORDER.filter((s) => storeSet.has(s)),
    ...[...storeSet].filter((s) => !STORE_ORDER.includes(s)).sort(),
  ];
  const storeIndex = new Map(stores.map((s, i) => [s, i]));

  // ---- 分類 / 品牌 / 優惠字串（去重，用索引節省體積）----
  const categories = [];
  const categoryIndex = new Map();
  const brands = [];
  const brandIndex = new Map();
  const offerTexts = [];
  const offerIndex = new Map();

  function indexOf(list, map, value) {
    const key = value || '';
    if (!map.has(key)) {
      map.set(key, list.length);
      list.push(key);
    }
    return map.get(key);
  }

  const items = [];
  const seenCodes = new Set();

  for (const p of today.priceWatch) {
    if (!p || !p.code || seenCodes.has(p.code)) continue;
    seenCodes.add(p.code);

    const prices = [];
    for (const pr of p.prices || []) {
      const cents = toCents(pr.price);
      const sIdx = storeIndex.get(pr.store);
      if (cents == null || sIdx == null) continue;
      // 同一超市有重複報價時保留最低
      const existing = prices.find((row) => row[0] === sIdx);
      if (existing) existing[1] = Math.min(existing[1], cents);
      else prices.push([sIdx, cents]);
    }
    if (prices.length === 0) continue;

    const offers = [];
    for (const o of p.offers || []) {
      const sIdx = storeIndex.get(o.store);
      const text = String(o.text || '').trim();
      if (sIdx == null || !text) continue;
      const oIdx = indexOf(offerTexts, offerIndex, text);
      if (!offers.some((row) => row[0] === sIdx && row[1] === oIdx)) {
        offers.push([sIdx, oIdx]);
      }
    }

    items.push([
      p.code,
      indexOf(brands, brandIndex, p.brand),
      p.name || '',
      indexOf(categories, categoryIndex, p.category),
      prices,
      offers,
    ]);
  }

  // 昨日各超市價格：code -> [[storeIdx, cents]]
  const prev = {};
  if (yesterday) {
    for (const p of yesterday.priceWatch || []) {
      if (!p || !p.code) continue;
      const rows = [];
      for (const pr of p.prices || []) {
        const cents = toCents(pr.price);
        const sIdx = storeIndex.get(pr.store);
        if (cents == null || sIdx == null) continue;
        rows.push([sIdx, cents]);
      }
      if (rows.length) prev[p.code] = rows;
    }
  }

  // 近 7 日每個貨品最低價（series）：code -> [[dayIdx, cents, storeIdx]]
  // dayIdx 0 = 最新（今日）
  const orderedDays = [ { ...today, date: todayDate }, ...pastDays ].slice(0, 7);
  const series = {};
  orderedDays.forEach((day, dayIdx) => {
    for (const p of day.priceWatch || []) {
      if (!p || !p.code) continue;
      let bestCents = null;
      let bestStore = -1;
      for (const pr of p.prices || []) {
        const cents = toCents(pr.price);
        const sIdx = storeIndex.get(pr.store);
        if (cents == null || sIdx == null) continue;
        if (bestCents == null || cents < bestCents) {
          bestCents = cents;
          bestStore = sIdx;
        }
      }
      if (bestCents == null) continue;
      (series[p.code] = series[p.code] || []).push([dayIdx, bestCents, bestStore]);
    }
  });

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const productsPayload = {
    date: todayDate,
    updatedAt: today.updatedAt || '',
    updatedAtHKT: today.updatedAtHKT || '',
    sourceCount: today.priceWatchCount || items.length,
    jetsoCount: today.jetsoCount || (today.jetso || []).length,
    stores,
    categories,
    brands,
    offerTexts,
    items,
  };

  const jetsoPayload = {
    date: todayDate,
    items: (today.jetso || []).map((j) => ({
      title: j.title || '',
      link: j.link || '',
      pubDate: j.pubDate || '',
      content: j.content || '',
    })),
  };

  const historyPayload = {
    dates: orderedDays.map((d) => d.date),
    updatedAtHKT: history.updatedAtHKT || '',
    stores,
    prev,
    series,
  };

  const write = (name, value) => {
    const file = path.join(OUT_DIR, name);
    fs.writeFileSync(file, JSON.stringify(value), 'utf8');
    return { file, size: fs.statSync(file).size };
  };

  const productsOut = write('products.json', productsPayload);
  const historyOut = write('history.json', historyPayload);
  const jetsoOut = write('jetso.json', jetsoPayload);

  const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
  console.log(
    `derived: ${items.length} 件貨品 · ${stores.length} 間超市 · ${categories.length} 個分類 · ${jetsoPayload.items.length} 則優惠`
  );
  console.log(`  products.json ${kb(productsOut.size)} · history.json ${kb(historyOut.size)} · jetso.json ${kb(jetsoOut.size)}`);
  console.log(`  今日：${todayDate}（${today.updatedAtHKT || today.updatedAt || ''}）`);
}

main();
