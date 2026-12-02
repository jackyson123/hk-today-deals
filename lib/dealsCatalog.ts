/**
 * 綜合優惠目錄（合併自 hk-deals 嘅 Supabase `public.deals`）
 *
 * hk-deals 匯入時只保留原文標題，merchant 一律係 feed 名、`expires_at` 同
 * `discount_percent` 全部係 null，所以要喺前端由標題拆返：
 *   「大家樂：晚市兩碗米線 $99（至30/11）」→ 商戶 / 標題 / 到期日 / 優惠重點
 * 拆出嚟嘅到期日會用嚟濾走已經過期嘅舊文，唔會好似原站咁連 11 月嘅都照列。
 */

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

/* ------------------------------------------------------------------ *
 * 資料來源（Supabase 公開讀取，anon/publishable key 本身公開設計）
 * 可用 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 覆蓋。
 * ------------------------------------------------------------------ */

export const DEALS_SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ovrhgxjrbpsgokoyjfgx.supabase.co';

export const DEALS_SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_CZfpQvq6V_UCxP6bxjPXQw_YhSjEzd0';

const DEAL_COLUMNS = [
  'id',
  'title',
  'merchant',
  'category',
  'description',
  'discount_percent',
  'area',
  'starts_at',
  'expires_at',
  'deal_url',
  'source_url',
  'source_name',
  'updated_at',
].join(',');

/** 直讀 Supabase REST（唔使 @supabase/supabase-js，少 30 KB bundle） */
export async function fetchRawDeals(signal?: AbortSignal): Promise<RawDeal[]> {
  const url =
    `${DEALS_SUPABASE_URL}/rest/v1/deals?select=${DEAL_COLUMNS}` +
    '&status=eq.active&order=updated_at.desc&limit=300';
  const res = await fetch(url, {
    headers: {
      apikey: DEALS_SUPABASE_ANON_KEY,
      Authorization: `Bearer ${DEALS_SUPABASE_ANON_KEY}`,
    },
    signal,
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`優惠資料庫回應 ${res.status}`);
  const rows: unknown = await res.json();
  if (!Array.isArray(rows)) throw new Error('優惠資料庫格式有誤');
  return rows as RawDeal[];
}

/* ------------------------------------------------------------------ *
 * 日期工具（全部以香港時間為準）
 * ------------------------------------------------------------------ */

export interface HkToday {
  year: number;
  month: number;
  day: number;
  /** yyyy-mm-dd */
  iso: string;
}

const HK_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Hong_Kong',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function hkToday(now: Date = new Date()): HkToday {
  const iso = HK_DATE.format(now); // en-CA → yyyy-mm-dd
  const [year, month, day] = iso.split('-').map((part) => Number.parseInt(part, 10));
  return { year, month, day, iso };
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function utcMs(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day);
}

/** 日／月冇年份：揀最接近今日而又唔會太舊嘅一年（12 月見到「至31/1」= 下年 1 月） */
function resolveDate(year: number, month: number, day: number, today: HkToday): string {
  const safeMonth = Math.min(Math.max(month, 1), 12);
  const safeDay = Math.min(Math.max(day, 1), daysInMonth(year, safeMonth));
  const todayMs = utcMs(today.year, today.month, today.day);
  const pastLimit = todayMs - 45 * 86400000;

  const candidates: number[] = [];
  for (const y of [today.year - 1, today.year, today.year + 1]) {
    const d = Math.min(safeDay, daysInMonth(y, safeMonth));
    candidates.push(utcMs(y, safeMonth, d));
  }
  const acceptable = candidates.filter((ms) => ms >= pastLimit).sort((a, b) => a - b);
  const picked = acceptable.length > 0 ? acceptable[0] : candidates.sort((a, b) => a - b)[0];
  const date = new Date(picked);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function daysUntil(isoDate: string, today: HkToday): number {
  const [y, m, d] = isoDate.split('-').map((part) => Number.parseInt(part, 10));
  return Math.round((utcMs(y, m, d) - utcMs(today.year, today.month, today.day)) / 86400000);
}

/* ------------------------------------------------------------------ *
 * 標題解析
 * ------------------------------------------------------------------ */

const MERCHANT_ALIASES: [RegExp, string][] = [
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

function normalizeMerchant(name: string): string {
  const trimmed = name.replace(/\s+/g, ' ').trim();
  for (const [pattern, canonical] of MERCHANT_ALIASES) {
    if (pattern.test(trimmed)) return canonical;
  }
  return trimmed;
}

function splitPrefix(title: string): { prefix: string; rest: string; matched: boolean } {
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
function isDateOnlyGroup(group: string): boolean {
  if (!/\d/.test(group) && !/星期|週末/.test(group)) return false;
  return /^[至由起到年月日0-9/／\-–—~、.\s（）()逢星期一二三四五六天日週末]*$/.test(group);
}

function stripTrailingDateGroups(text: string): string {
  let out = text.trim();
  for (let i = 0; i < 4; i += 1) {
    const match = out.match(/[（(]([^（）()]*)[）)]\s*$/);
    if (!match || match.index === undefined) break;
    if (!isDateOnlyGroup(match[1])) break;
    out = out.slice(0, match.index).trim();
  }
  return out || text.trim();
}

interface ParsedDates {
  endsOn: string | null;
  startsOn: string | null;
  recurring: string | null;
}

/** 由標題括號拆開始日／到期日；多段日期取最遲嗰日（即優惠最後可用日） */
export function parseDealDates(title: string, today: HkToday): ParsedDates {
  const groups = [...title.matchAll(/[（(]([^（）()]*)[）)]/g)].map((m) => m[1]);
  const ends: string[] = [];
  const starts: string[] = [];
  let recurring: string | null = null;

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

  const latest = (list: string[]) => (list.length ? list.slice().sort().slice(-1)[0] : null);

  return {
    endsOn: latest(ends),
    startsOn: latest(starts),
    recurring,
  };
}

/** 「88折」＝ 付 88%，即 12% off；「8折」＝ 付 80%，即 20% off */
function zheDiscount(value: number): number {
  const paid = value >= 10 ? value : value * 10;
  return Math.round(100 - paid);
}

const HIGHLIGHT_RULES: { pattern: RegExp; label: (match: RegExpMatchArray) => string; discount?: (m: RegExpMatchArray) => number }[] = [
  { pattern: /買\s*(\d+)\s*送\s*(\d+)/, label: (m) => `買${m[1]}送${m[2]}` },
  { pattern: /(\d+)\s*件\s*(\d{1,2})\s*折/, label: (m) => `${m[1]}件${m[2]}折`, discount: (m) => zheDiscount(Number(m[2])) },
  { pattern: /低至\s*(\d{1,2}(?:\.\d)?)\s*折/, label: (m) => `低至${m[1]}折`, discount: (m) => zheDiscount(Number(m[1])) },
  { pattern: /(\d{1,2}(?:\.\d)?)\s*折/, label: (m) => `${m[1]}折`, discount: (m) => zheDiscount(Number(m[1])) },
  { pattern: /半[額價]/, label: () => '半價', discount: () => 50 },
  { pattern: /\$(\d+(?:\.\d+)?)\s*起/, label: (m) => `$${m[1]}起` },
  { pattern: /\$(\d+(?:\.\d+)?)/, label: (m) => `$${m[1]}` },
];

/** 卡片重點標籤：買1送1 / 3件88折 / 低至1折 / $99 起 … */
export function parseHighlight(title: string): { highlight: string | null; discountPercent: number | null } {
  for (const rule of HIGHLIGHT_RULES) {
    const match = title.match(rule.pattern);
    if (!match) continue;
    const percent = rule.discount ? Math.round(rule.discount(match)) : null;
    if (percent !== null && (percent <= 0 || percent > 95)) continue;
    return { highlight: rule.label(match), discountPercent: percent };
  }
  return { highlight: null, discountPercent: null };
}

const CATEGORY_EMOJI: Record<string, string> = {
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

export function categoryEmoji(category: string): string {
  return CATEGORY_EMOJI[category] ?? '🏷️';
}

/* ------------------------------------------------------------------ *
 * 組裝
 * ------------------------------------------------------------------ */

export function toCatalogDeal(raw: RawDeal, today: HkToday = hkToday()): CatalogDeal | null {
  const rawTitle = (raw.title ?? '').replace(/\s+/g, ' ').trim();
  if (!rawTitle) return null;

  const { prefix, rest, matched } = splitPrefix(rawTitle);
  let merchants: string[] = [];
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
  const endsOn = raw.expires_at ? raw.expires_at.slice(0, 10) : dates.endsOn;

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
    id: raw.id ?? `${rawTitle}-${raw.updated_at ?? ''}`,
    merchant: merchants.join(' · '),
    merchants,
    title: displayTitle,
    rawTitle,
    category: (raw.category ?? '').trim() || '其他',
    area: (raw.area ?? '').trim() || '全香港',
    endsOn,
    daysLeft: endsOn ? daysUntil(endsOn, today) : null,
    recurring: dates.recurring,
    highlight: displayHighlight,
    discountPercent: dbPercent ?? discountPercent,
    url: raw.deal_url || raw.source_url || '',
    source: (raw.source_name ?? '').trim(),
    updatedAt: raw.updated_at ?? '',
  };
}

export interface CatalogResult {
  /** 未過期、有得用嘅優惠（已按最新排好） */
  deals: CatalogDeal[];
  /** 因為過期而被濾走嘅數量 */
  expiredCount: number;
  /** 資料最後更新時間（最新 updated_at） */
  updatedAt: string;
}

/**
 * 將 Supabase 原始資料變成可以顯示嘅目錄：
 * 過期（endsOn < 今日）嘅剔走，未拆到日子嘅照留。
 */
export function buildCatalog(raw: RawDeal[], today: HkToday = hkToday()): CatalogResult {
  const all = raw
    .map((row) => toCatalogDeal(row, today))
    .filter((deal): deal is CatalogDeal => Boolean(deal));

  const live = all.filter((deal) => deal.daysLeft === null || deal.daysLeft >= 0);
  const expiredCount = all.length - live.length;

  live.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

  // 同一篇優惠重覆匯入就保留最新嗰條
  const seen = new Set<string>();
  const unique = live.filter((deal) => {
    const key = `${deal.merchants.join('|')}|${deal.title}|${deal.endsOn ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const updatedAt = all.reduce((latest, deal) => (deal.updatedAt > latest ? deal.updatedAt : latest), '');

  return { deals: unique, expiredCount, updatedAt };
}

/* ------------------------------------------------------------------ *
 * 後備：Jetso Club RSS（derived/jetso.json）
 * ------------------------------------------------------------------ */

export function catalogFromJetso(
  items: { title: string; link: string; pubDate: string; content: string }[],
  today: HkToday = hkToday()
): CatalogDeal[] {
  return items.map((item, index) => {
    const rawTitle = (item.title ?? '').replace(/\s+/g, ' ').trim();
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
    const deal: CatalogDeal = {
      ...base,
      summary: item.content,
      // RSS 項目用發佈日期當「更新時間」，新嘅排前
      updatedAt: stamp,
      source: 'Jetso Club',
    };
    return deal;
  }).filter((deal): deal is CatalogDeal => Boolean(deal));
}

/* ------------------------------------------------------------------ *
 * 篩選 / 排序
 * ------------------------------------------------------------------ */

export interface Facet {
  name: string;
  count: number;
}

export function categoryFacets(deals: CatalogDeal[]): Facet[] {
  const counts = new Map<string, number>();
  for (const deal of deals) {
    counts.set(deal.category, (counts.get(deal.category) ?? 0) + 1);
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

export function merchantFacets(deals: CatalogDeal[], limit = 14): Facet[] {
  const counts = new Map<string, number>();
  for (const deal of deals) {
    for (const merchant of deal.merchants) {
      counts.set(merchant, (counts.get(merchant) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .filter((facet) => facet.count >= 2)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-HK'))
    .slice(0, limit);
}

export type CatalogSort = 'fresh' | 'ending' | 'discount';

export function searchCatalog(deals: CatalogDeal[], query: string): CatalogDeal[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return deals;
  const terms = needle.split(/\s+/).filter(Boolean);
  return deals.filter((deal) => {
    const haystack = `${deal.rawTitle} ${deal.merchant} ${deal.category} ${deal.highlight ?? ''}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export function sortCatalog(deals: CatalogDeal[], sort: CatalogSort): CatalogDeal[] {
  const rows = [...deals];
  switch (sort) {
    case 'ending':
      return rows.sort((a, b) => {
        const aEnd = a.endsOn ?? '9999-12-31';
        const bEnd = b.endsOn ?? '9999-12-31';
        return aEnd.localeCompare(bEnd) || (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });
    case 'discount':
      return rows.sort(
        (a, b) =>
          (b.discountPercent ?? -1) - (a.discountPercent ?? -1) ||
          (b.updatedAt || '').localeCompare(a.updatedAt || '')
      );
    default:
      return rows.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }
}

export interface CatalogStats {
  total: number;
  merchants: number;
  endingSoon: number;
}

export function catalogStats(deals: CatalogDeal[]): CatalogStats {
  const merchants = new Set<string>();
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

export function expiryLabel(deal: CatalogDeal): string | null {
  if (deal.endsOn) {
    const [y, m, d] = deal.endsOn.split('-').map((part) => Number.parseInt(part, 10));
    const date = new Date(Date.UTC(y, m - 1, d, 4));
    if (deal.daysLeft === 0) return '今日最後';
    if (deal.daysLeft === 1) return '聽日完';
    if (deal.daysLeft !== null && deal.daysLeft <= 7) return `尚餘 ${deal.daysLeft} 日`;
    return `至 ${END_DATE_LABEL.format(date)}`;
  }
  if (deal.recurring) return deal.recurring;
  return null;
}

export function updatedLabel(iso: string): string {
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
