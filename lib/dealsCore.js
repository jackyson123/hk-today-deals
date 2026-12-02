'use strict';

/**
 * 優惠目錄核心邏輯（純 JavaScript，無任何外部依賴）
 *
 * 同一份邏輯會被三個地方用到：
 *   1. scripts/update-data.js  — 每日合併 Jetso Club RSS、清走過期優惠
 *   2. scripts/build-derived.js — build 前將累積優惠整理成 public/data/derived/jetso.json
 *   3. lib/dealsCatalog.ts / 前端 — 只做顯示（重新計尚餘日數、篩選、排序）
 *
 * 原本喺 lib/dealsCatalog.ts 嘅拆標題邏輯（商戶、到期日、優惠重點）一字不漏搬過嚟，
 * 咁 build 時同瀏覽器見到嘅結果一定一致。
 *
 * 標題例子：「大家樂：晚市兩碗米線 $99（至30/11）」
 *   → 商戶「大家樂」、標題「晚市兩碗米線」、到期日 2026-11-30、重點「$99」
 */

/* ------------------------------------------------------------------ *\
 * 日期工具（全部以香港時間為準）
\* ------------------------------------------------------------------ */

const HK_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Hong_Kong',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** @returns {{year:number, month:number, day:number, iso:string}} */
function hkToday(now = new Date()) {
  const iso = HK_DATE.format(now); // en-CA → yyyy-mm-dd
  const [year, month, day] = iso.split('-').map((part) => Number.parseInt(part, 10));
  return { year, month, day, iso };
}

function pad(n) {
  return n < 10 ? `0${n}` : String(n);
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function utcMs(year, month, day) {
  return Date.UTC(year, month - 1, day);
}

/** 日／月冇年份：揀最接近今日而又唔會太舊嘅一年（12 月見到「至31/1」= 下年 1 月） */
function resolveDate(year, month, day, today) {
  const safeMonth = Math.min(Math.max(month, 1), 12);
  const safeDay = Math.min(Math.max(day, 1), daysInMonth(year, safeMonth));
  const todayMs = utcMs(today.year, today.month, today.day);
  const pastLimit = todayMs - 45 * 86400000;

  const candidates = [];
  for (const y of [today.year - 1, today.year, today.year + 1]) {
    const d = Math.min(safeDay, daysInMonth(y, safeMonth));
    candidates.push(utcMs(y, safeMonth, d));
  }
  const acceptable = candidates.filter((ms) => ms >= pastLimit).sort((a, b) => a - b);
  const picked = acceptable.length > 0 ? acceptable[0] : candidates.sort((a, b) => a - b)[0];
  const date = new Date(picked);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function daysUntil(isoDate, today) {
  const [y, m, d] = isoDate.split('-').map((part) => Number.parseInt(part, 10));
  return Math.round((utcMs(y, m, d) - utcMs(today.year, today.month, today.day)) / 86400000);
}

/* ------------------------------------------------------------------ *\
 * 標題解析
\* ------------------------------------------------------------------ */

const MERCHANT_ALIASES = [
  [/^惠康超級市場|^惠康/, '惠康'],
  [/^百佳超級市場|^百佳超市|^百佳/, '百佳'],
  [/^Market Place/, 'Market Place'],
  [/^萬寧/, '萬寧'],
  [/^屈臣氏/, '屈臣氏'],
  [/^宜家 ?IKEA|^IKEA ?宜家|^IKEA/, 'IKEA'],
  [/^麥當勞 ?(?:App|APP)?/, '麥當勞'],
  [/^大快活 ?(?:App|APP)?/, '大快活'],
  [/^阿波羅 ?Appolo|^阿波羅/, '阿波羅'],
  [/^7-Eleven/, '7-Eleven'],
  [/^OK便利店/, 'OK便利店'],
  [/^759 ?阿信屋/, '759 阿信屋'],
  [/^龍豐/, '龍豐'],
  [/^優品360/, '優品360'],
  [/^大生生活超市/, '大生生活超市'],
  [/^佳宝食品超級市場|^佳宝/, '佳宝食品超級市場'],
  [/^千色 ?Citistore/, '千色 Citistore'],
  [/^永安百貨/, '永安百貨'],
  [/^崇光百貨/, '崇光百貨'],
  [/^實惠 ?Pricerite/, '實惠 Pricerite'],
  [/^莎莎/, '莎莎'],
  [/^大家樂/, '大家樂'],
  [/^美心西餅/, '美心西餅'],
  [/^美心MX/, '美心MX'],
  [/^美心/, '美心'],
  [/^東海堂/, '東海堂'],
  [/^聖安娜/, '聖安娜'],
  [/^吉野家/, '吉野家'],
  [/^譚仔雲南米線/, '譚仔雲南米線'],
  [/^爭鮮(?:迴轉|外帶)?壽司/, '爭鮮'],
  [/^壽司郎/, '壽司郎'],
  [/^元気寿司/, '元気寿司'],
  [/^一粥麵/, '一粥麵'],
  [/^Pizza Hut/i, 'Pizza Hut'],
  [/^KFC/i, 'KFC'],
  [/^MOS Burger/i, 'MOS Burger'],
  [/^Subway/i, 'Subway'],
  [/^GODIVA/i, 'GODIVA'],
  [/^Häagen-Dazs/i, 'Häagen-Dazs'],
  [/^Uniqlo/i, 'Uniqlo'],
  [/^GU\b/i, 'GU'],
  [/^bossini/i, 'bossini'],
  [/^AEON/, 'AEON'],
  [/^Daiso Japan/, 'Daiso Japan'],
  [/^Big C/i, 'Big C'],
  [/^樓上/, '樓上'],
  [/^眼鏡88/, '眼鏡88'],
  [/^六合彩/, '六合彩'],
  [/^MTR Mobile/i, 'MTR Mobile'],
];

function normalizeMerchant(name) {
  const trimmed = name.replace(/\s+/g, ' ').trim();
  for (const [pattern, canonical] of MERCHANT_ALIASES) {
    if (pattern.test(trimmed)) return canonical;
  }
  return trimmed;
}

function splitPrefix(title) {
  const clean = title.replace(/\s+/g, ' ').trim();
  const full = clean.indexOf('：');
  if (full > 0 && full <= 24) {
    return { prefix: clean.slice(0, full).trim(), rest: clean.slice(full + 1).trim(), matched: true };
  }
  const half = clean.indexOf(':');
  // 避免把「12:00」之類當成商戶
  if (half > 0 && half <= 24 && !/^\d+$/.test(clean.slice(0, half).trim())) {
    return { prefix: clean.slice(0, half).trim(), rest: clean.slice(half + 1).trim(), matched: true };
  }
  return { prefix: '', rest: clean, matched: false };
}

/** 括號入面係咪只係日期／週期（用嚟喺標題尾巴剃走重複嘅日期） */
function isDateOnlyGroup(group) {
  if (!/\d/.test(group) && !/星期|週末/.test(group)) return false;
  return /^[至由起到年月日0-9/／\-–—~、.\s（）()逢星期一二三四五六天日週末]*$/.test(group);
}

function stripTrailingDateGroups(text) {
  let out = text.trim();
  for (let i = 0; i < 4; i += 1) {
    const match = out.match(/[（(]([^（）()]*)[）)]\s*$/);
    if (!match || match.index === undefined) break;
    if (!isDateOnlyGroup(match[1])) break;
    out = out.slice(0, match.index).trim();
  }
  return out || text.trim();
}

/** 由標題括號拆開始日／到期日；多段日期取最遲嗰日（即優惠最後可用日） */
function parseDealDates(title, today) {
  const groups = [...title.matchAll(/[（(]([^（）()]*)[）)]/g)].map((m) => m[1]);
  const ends = [];
  const starts = [];
  let recurring = null;

  for (const group of groups) {
    // 同一個括號可能有多段日期（「至22/11、27-29/11」），逐段拆走再拆下一段
    let text = group.replace(/\u3000/g, ' ').trim();

    for (let guard = 0; guard < 8 && text; guard += 1) {
      // 至 8/12 或 至 8/12/2026
      const toMatch = text.match(/至\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
      if (toMatch) {
        ends.push(resolveDate(today.year, Number(toMatch[2]), Number(toMatch[1]), today));
        text = text.replace(toMatch[0], ' ').trim();
        continue;
      }

      // 30/11-27/12 或 2/12 - 7/12
      const crossRange = text.match(/(\d{1,2})\/(\d{1,2})\s*[-–—~]\s*(\d{1,2})\/(\d{1,2})/);
      if (crossRange) {
        ends.push(resolveDate(today.year, Number(crossRange[4]), Number(crossRange[3]), today));
        starts.push(resolveDate(today.year, Number(crossRange[2]), Number(crossRange[1]), today));
        text = text.replace(crossRange[0], ' ').trim();
        continue;
      }

      // 2-7/12（同一個月）
      const sameMonthRange = text.match(/(\d{1,2})\s*[-–—~]\s*(\d{1,2})\/(\d{1,2})/);
      if (sameMonthRange) {
        const month = Number(sameMonthRange[3]);
        starts.push(resolveDate(today.year, month, Number(sameMonthRange[1]), today));
        ends.push(resolveDate(today.year, month, Number(sameMonthRange[2]), today));
        text = text.replace(sameMonthRange[0], ' ').trim();
        continue;
      }

      // 1/12起
      const fromMatch = text.match(/(\d{1,2})\/(\d{1,2})\s*起/);
      if (fromMatch) {
        starts.push(resolveDate(today.year, Number(fromMatch[2]), Number(fromMatch[1]), today));
        text = text.replace(fromMatch[0], ' ').trim();
        continue;
      }

      // 12月 逢星期二 / 逢星期日
      const weekly = text.match(/逢[^，,。、]*?星期[一二三四五六日天]/);
      if (weekly) {
        if (!recurring) recurring = weekly[0].trim();
        text = text.replace(weekly[0], ' ').trim();
        continue;
      }
      const weekend = text.match(/星期六日|週末/);
      if (weekend) {
        if (!recurring) recurring = '逢週末';
        text = text.replace(weekend[0], ' ').trim();
        continue;
      }

      // 單一日（1/12）＝ 只限當日
      const single = text.match(/(\d{1,2})\/(\d{1,2})/);
      if (single) {
        ends.push(resolveDate(today.year, Number(single[2]), Number(single[1]), today));
        text = text.replace(single[0], ' ').trim();
        continue;
      }

      break;
    }
  }

  const latest = (list) => (list.length ? list.slice().sort().slice(-1)[0] : null);

  return {
    endsOn: latest(ends),
    startsOn: latest(starts),
    recurring,
  };
}

/** 「88折」＝ 付 88%，即 12% off；「8折」＝ 付 80%，即 20% off */
function zheDiscount(value) {
  const paid = value >= 10 ? value : value * 10;
  return Math.round(100 - paid);
}

const HIGHLIGHT_RULES = [
  { pattern: /買\s*(\d+)\s*送\s*(\d+)/, label: (m) => `買${m[1]}送${m[2]}` },
  { pattern: /(\d+)\s*件\s*(\d{1,2})\s*折/, label: (m) => `${m[1]}件${m[2]}折`, discount: (m) => zheDiscount(Number(m[2])) },
  { pattern: /低至\s*(\d{1,2}(?:\.\d)?)\s*折/, label: (m) => `低至${m[1]}折`, discount: (m) => zheDiscount(Number(m[1])) },
  { pattern: /(\d{1,2}(?:\.\d)?)\s*折/, label: (m) => `${m[1]}折`, discount: (m) => zheDiscount(Number(m[1])) },
  { pattern: /半[額價]/, label: () => '半價', discount: () => 50 },
  { pattern: /\$(\d+(?:\.\d+)?)\s*起/, label: (m) => `$${m[1]}起` },
  { pattern: /\$(\d+(?:\.\d+)?)/, label: (m) => `$${m[1]}` },
];

/** 卡片重點標籤：買1送1 / 3件88折 / 低至1折 / $99 起 … */
function parseHighlight(title) {
  for (const rule of HIGHLIGHT_RULES) {
    const match = title.match(rule.pattern);
    if (!match) continue;
    const percent = rule.discount ? Math.round(rule.discount(match)) : null;
    if (percent !== null && (percent <= 0 || percent > 95)) continue;
    return { highlight: rule.label(match), discountPercent: percent };
  }
  return { highlight: null, discountPercent: null };
}

const CATEGORY_EMOJI = {
  飲食: '🍜',
  購物: '🛍️',
  超市: '🛒',
  娛樂: '🎬',
  交通: '🚇',
  旅遊: '✈️',
  電子產品: '📱',
  生活: '✨',
  其他: '🏷️',
};

const CATEGORY_ORDER = ['飲食', '超市', '購物', '娛樂', '交通', '旅遊', '電子產品', '生活', '其他'];

function categoryEmoji(category) {
  return CATEGORY_EMOJI[category] || '🏷️';
}

/* ------------------------------------------------------------------ *\
 * 組裝
\* ------------------------------------------------------------------ */

function toCatalogDeal(raw, today = hkToday()) {
  const rawTitle = (raw.title || '').replace(/\s+/g, ' ').trim();
  if (!rawTitle) return null;

  const { prefix, rest, matched } = splitPrefix(rawTitle);
  let merchants = [];
  let title = rest;

  if (matched) {
    merchants = prefix
      .split(/\s*[/／]\s*/)
      .map((name) => normalizeMerchant(name))
      .filter(Boolean);
  } else {
    for (const [pattern, canonical] of MERCHANT_ALIASES) {
      const aliasMatch = rest.match(pattern);
      if (aliasMatch) {
        merchants = [canonical];
        title = rest.slice(aliasMatch[0].length).replace(/^\s*(?:超級市場|超市)\s*/, '').trim();
        break;
      }
    }
  }

  const dates = parseDealDates(rawTitle, today);
  const { highlight, discountPercent } = parseHighlight(rawTitle);

  // DB 有 discount_percent 就用 DB 嘅
  const dbPercent =
    typeof raw.discount_percent === 'number' && raw.discount_percent > 0 && raw.discount_percent <= 100
      ? raw.discount_percent
      : null;

  const cleanedTitle = stripTrailingDateGroups(title || rest) || rawTitle;
  const endsOn = raw.expires_at ? String(raw.expires_at).slice(0, 10) : dates.endsOn;

  // 標題尾巴已經寫住重點（「自家品牌日 3件88折」）就唔再重複顯示 badge；
  // 剩返嘅字太少（「日日買1送1」）就保留標題、收起 badge。
  let displayTitle = cleanedTitle;
  let displayHighlight = highlight;
  if (highlight) {
    const index = displayTitle.lastIndexOf(highlight);
    const atEnd = index >= 0 && index + highlight.length >= displayTitle.length;
    if (atEnd) {
      const head = displayTitle.slice(0, index).trim().replace(/[，,、\-–—/：:]$/, '').trim();
      if (head.length >= 3) displayTitle = head;
      else displayHighlight = null;
    }
  }

  return {
    id: raw.id || `${rawTitle}-${raw.updated_at || ''}`,
    merchant: merchants.join(' · '),
    merchants,
    title: displayTitle,
    rawTitle,
    category: (raw.category || '').trim() || '其他',
    area: (raw.area || '').trim() || '全香港',
    endsOn,
    daysLeft: endsOn ? daysUntil(endsOn, today) : null,
    recurring: dates.recurring,
    highlight: displayHighlight,
    discountPercent: dbPercent !== null ? dbPercent : discountPercent,
    url: raw.deal_url || raw.source_url || '',
    source: (raw.source_name || '').trim(),
    updatedAt: raw.updated_at || '',
  };
}

/**
 * 將原始資料變成可以顯示嘅目錄：
 * 過期（endsOn < 今日）嘅剔走，未拆到日子嘅照留。
 */
function buildCatalog(raw, today = hkToday()) {
  const all = raw.map((row) => toCatalogDeal(row, today)).filter(Boolean);

  const live = all.filter((deal) => deal.daysLeft === null || deal.daysLeft >= 0);
  const expiredCount = all.length - live.length;

  live.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

  // 同一篇優惠重覆匯入就保留最新嗰條
  const seen = new Set();
  const unique = live.filter((deal) => {
    const key = `${deal.merchants.join('|')}|${deal.title}|${deal.endsOn || ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const updatedAt = all.reduce((latest, deal) => (deal.updatedAt > latest ? deal.updatedAt : latest), '');

  return { deals: unique, expiredCount, updatedAt };
}

/**
 * 前端用：derived/jetso.json 可能係琴日 build 出嚟，
 * 所以用今日重新計一次尚餘日數，順手剔走啱啱過期嘅。
 */
function refreshCatalog(deals, today = hkToday()) {
  const refreshed = deals.map((deal) => ({
    ...deal,
    daysLeft: deal.endsOn ? daysUntil(deal.endsOn, today) : null,
  }));
  const live = refreshed.filter((deal) => deal.daysLeft === null || deal.daysLeft >= 0);
  const expiredCount = refreshed.length - live.length;
  live.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  return { deals: live, expiredCount };
}

/* ------------------------------------------------------------------ *\
 * 後備：Jetso Club RSS（由 latest.json 嘅 jetso 陣列直接砌卡）
\* ------------------------------------------------------------------ */

function catalogFromJetso(items, today = hkToday()) {
  return items
    .map((item, index) => {
      const rawTitle = (item.title || '').replace(/\s+/g, ' ').trim();
      const base = toCatalogDeal(
        {
          id: `jetso-${index}`,
          title: rawTitle,
          category: '其他',
          updated_at: item.pubDate || '',
          source_name: 'Jetso Club RSS',
          deal_url: item.link,
          source_url: item.link,
        },
        today
      );
      if (!base) return null;
      const published = item.pubDate ? new Date(item.pubDate) : null;
      const stamp = published && !Number.isNaN(published.getTime()) ? published.toISOString() : '';
      return {
        ...base,
        summary: item.content,
        // RSS 項目用發佈日期當「更新時間」，新嘅排前
        updatedAt: stamp,
        source: 'Jetso Club',
      };
    })
    .filter(Boolean);
}

/* ------------------------------------------------------------------ *\
 * 篩選 / 排序 / 標籤
\* ------------------------------------------------------------------ */

function categoryFacets(deals) {
  const counts = new Map();
  for (const deal of deals) {
    counts.set(deal.category, (counts.get(deal.category) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => {
      const ai = CATEGORY_ORDER.indexOf(a.name);
      const bi = CATEGORY_ORDER.indexOf(b.name);
      if (ai !== bi) return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      return b.count - a.count;
    });
}

function merchantFacets(deals, limit = 14) {
  const counts = new Map();
  for (const deal of deals) {
    for (const merchant of deal.merchants) {
      counts.set(merchant, (counts.get(merchant) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .filter((facet) => facet.count >= 2)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-HK'))
    .slice(0, limit);
}

function searchCatalog(deals, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return deals;
  const terms = needle.split(/\s+/).filter(Boolean);
  return deals.filter((deal) => {
    const haystack = `${deal.rawTitle} ${deal.merchant} ${deal.category} ${deal.highlight || ''}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

function sortCatalog(deals, sort) {
  const rows = [...deals];
  switch (sort) {
    case 'ending':
      return rows.sort((a, b) => {
        const aEnd = a.endsOn || '9999-12-31';
        const bEnd = b.endsOn || '9999-12-31';
        return aEnd.localeCompare(bEnd) || (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });
    case 'discount':
      return rows.sort(
        (a, b) => (b.discountPercent === null || b.discountPercent === undefined ? -1 : b.discountPercent) -
          (a.discountPercent === null || a.discountPercent === undefined ? -1 : a.discountPercent) ||
          (b.updatedAt || '').localeCompare(a.updatedAt || '')
      );
    default:
      return rows.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }
}

function catalogStats(deals) {
  const merchants = new Set();
  let endingSoon = 0;
  for (const deal of deals) {
    for (const merchant of deal.merchants) merchants.add(merchant);
    if (deal.daysLeft !== null && deal.daysLeft <= 3) endingSoon += 1;
  }
  return { total: deals.length, merchants: merchants.size, endingSoon };
}

const END_DATE_LABEL = new Intl.DateTimeFormat('zh-HK', {
  timeZone: 'Asia/Hong_Kong',
  month: 'long',
  day: 'numeric',
});

function expiryLabel(deal) {
  if (deal.endsOn) {
    const [y, m, d] = deal.endsOn.split('-').map((part) => Number.parseInt(part, 10));
    const date = new Date(Date.UTC(y, m - 1, d, 4));
    if (deal.daysLeft === 0) return '今日最後';
    if (deal.daysLeft === 1) return '聽日完';
    if (deal.daysLeft !== null && deal.daysLeft !== undefined && deal.daysLeft <= 7) return `尚餘 ${deal.daysLeft} 日`;
    return `至 ${END_DATE_LABEL.format(date)}`;
  }
  if (deal.recurring) return deal.recurring;
  return null;
}

function updatedLabel(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('zh-HK', {
    timeZone: 'Asia/Hong_Kong',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

module.exports = {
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
};
