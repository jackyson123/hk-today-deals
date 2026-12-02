import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { hkToday } from '@/lib/dealsCatalog';
import {
  categoryFor,
  fingerprint,
  mergeDeals,
  pruneDeals,
  toDealRecord,
} from '../../scripts/update-data.js';
import { buildJetsoPayload } from '../../scripts/build-derived.js';

const TODAY = hkToday(new Date('2026-12-02T04:30:00Z')); // 香港時間 12:30

function rss(title: string, link: string, pubDate = '2026-12-02T00:30:00.000Z', content = '') {
  return { title, link, pubDate, content };
}

function deal(overrides: Record<string, unknown> = {}) {
  return {
    id: 'x',
    title: 'Pizza Hut：日日買1送1',
    merchant: 'Jetso Club 著數俱樂部',
    category: '生活',
    description: null,
    discount_percent: null,
    area: '全香港',
    starts_at: '2026-11-20T00:00:00.000Z',
    expires_at: null,
    deal_url: 'https://www.jetsoclub.com/2026/11/pizza.html',
    source_url: 'https://feeds2.feedburner.com/jetsoclub',
    source_name: 'Jetso Club 著數俱樂部',
    updated_at: '2026-11-20T00:00:00.000Z',
    ...overrides,
  };
}

describe('fingerprint', () => {
  it('同 hk-deals 一樣用 sha256(link || title)', () => {
    const link = 'http://www.jetsoclub.com/2026/12/deal.html';
    const expected = createHash('sha256').update(link).digest('hex');
    expect(fingerprint(link, '任何標題')).toBe(expected);
    expect(fingerprint('', '只有標題')).toBe(
      createHash('sha256').update('只有標題').digest('hex')
    );
  });
});

describe('toDealRecord', () => {
  it('將 RSS 項目轉成優惠記錄，分類跟 hk-deals 舊規則', () => {
    const record = toDealRecord(
      rss('壽司郎：新主菜單商品（2/12起）', 'https://www.jetsoclub.com/2026/12/sushi.html', '2026-12-01T07:12:00.000Z')
    )!;
    expect(record.id).toBe(fingerprint('https://www.jetsoclub.com/2026/12/sushi.html', '壽司郎：新主菜單商品（2/12起）'));
    expect(record.title).toBe('壽司郎：新主菜單商品（2/12起）');
    expect(record.category).toBe('生活'); // 舊 ingest 規則冇「壽司」關鍵字，保持一致
    expect(record.source_name).toBe('Jetso Club 著數俱樂部');
    expect(record.starts_at).toBe('2026-12-01T07:12:00.000Z');
    expect(record.deal_url).toBe('https://www.jetsoclub.com/2026/12/sushi.html');
  });

  it('冇標題或者冇有效連結就唔收', () => {
    expect(toDealRecord(rss('', 'https://example.com'))).toBeNull();
    expect(toDealRecord(rss('有標題', 'javascript:void(0)'))).toBeNull();
  });

  it('分類關鍵字對應', () => {
    expect(categoryFor('超市 百佳 購物')).toBe('購物');
    expect(categoryFor('港鐵 交通')).toBe('交通');
    expect(categoryFor('完全無關')).toBe('生活');
  });
});

describe('mergeDeals', () => {
  it('同一個 fingerprint 只留一條，重覆 RSS 唔會疊加', () => {
    const first = toDealRecord(rss('7-Eleven：$10一口價（至15/12）', 'https://www.jetsoclub.com/a.html'))!;
    const again = toDealRecord(rss('7-Eleven：$10一口價（至15/12）', 'https://www.jetsoclub.com/a.html'))!;
    const { deals, added } = mergeDeals([], [first, again]);
    expect(deals).toHaveLength(1);
    expect(added).toBe(1);
  });

  it('保留最早發佈日、最新更新時間，新資料較新就更新標題', () => {
    const prev = deal({
      title: '7-Eleven：$10一口價（至15/12）',
      starts_at: '2026-12-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
      deal_url: 'https://www.jetsoclub.com/a.html',
    });
    const next = deal({
      title: '7-Eleven：$10一口價 加推（至15/12）',
      starts_at: '2026-12-02T00:00:00.000Z',
      updated_at: '2026-12-02T00:00:00.000Z',
      deal_url: 'https://www.jetsoclub.com/a.html',
    });
    const { deals } = mergeDeals([prev], [next]);
    expect(deals).toHaveLength(1);
    expect(deals[0].title).toBe('7-Eleven：$10一口價 加推（至15/12）');
    expect(deals[0].starts_at).toBe('2026-12-01T00:00:00.000Z');
    expect(deals[0].updated_at).toBe('2026-12-02T00:00:00.000Z');
  });

  it('唔同連結就當兩條優惠', () => {
    const a = toDealRecord(rss('屈臣氏：自家品牌日（2/12）', 'https://www.jetsoclub.com/a.html'))!;
    const b = toDealRecord(rss('屈臣氏：自家品牌日（2/12）', 'https://www.jetsoclub.com/b.html'))!;
    expect(mergeDeals([], [a, b]).deals).toHaveLength(2);
  });
});

describe('pruneDeals', () => {
  it('清走標題已過期嘅優惠，保留今日最後同無日期嘅', () => {
    const rows = [
      deal({ id: 'a', title: '大家樂：火鍋堅料大折日（至30/11）', deal_url: 'https://e.com/a' }),
      deal({ id: 'b', title: '屈臣氏：自家品牌日（2/12）', deal_url: 'https://e.com/b' }),
      deal({ id: 'c', title: 'Pizza Hut：日日買1送1', deal_url: 'https://e.com/c' }),
      deal({ id: 'd', title: '百佳：優惠券（至31/12）', deal_url: 'https://e.com/d' }),
    ];
    const { deals, expired } = pruneDeals(rows, TODAY);
    expect(expired).toBe(1);
    expect(deals.map((d) => d.id)).toEqual(['b', 'c', 'd']);
  });

  it('用 expires_at 判斷過期（即使標題冇日期）', () => {
    const rows = [
      deal({ id: 'a', title: '永安百貨：健康用品（至31/12）', expires_at: '2026-11-01', deal_url: 'https://e.com/a' }),
      deal({ id: 'b', title: '永安百貨：健康用品', expires_at: '2026-12-20', deal_url: 'https://e.com/b' }),
    ];
    const { deals, expired } = pruneDeals(rows, TODAY);
    expect(expired).toBe(1);
    expect(deals.map((d) => d.id)).toEqual(['b']);
  });

  it('無日期又太舊（超過 180 日）先清走', () => {
    const rows = [
      deal({ id: 'old', title: 'Pizza Hut：日日買1送1', starts_at: '2026-05-01T00:00:00.000Z', deal_url: 'https://e.com/old' }),
      deal({ id: 'new', title: 'Pizza Hut：日日買1送1 第二浪', starts_at: '2026-11-01T00:00:00.000Z', deal_url: 'https://e.com/new' }),
    ];
    const { deals, stale } = pruneDeals(rows, TODAY);
    expect(stale).toBe(1);
    expect(deals.map((d) => d.id)).toEqual(['new']);
  });
});

describe('build-derived · jetso.json', () => {
  const dealsHistory = [
    deal({
      id: 'a',
      title: '屈臣氏：自家品牌日 3件88折（2/12）',
      category: '生活',
      deal_url: 'https://e.com/a',
      updated_at: '2026-12-02T00:53:00.000Z',
    }),
    deal({
      id: 'b',
      title: '大家樂：火鍋堅料大折日（至30/11）',
      category: '飲食',
      deal_url: 'https://e.com/b',
    }),
    deal({
      id: 'c',
      title: '麥當勞：Pokémon美食 第二浪（1/12起）',
      category: '飲食',
      deal_url: 'https://e.com/c',
      updated_at: '2026-12-01T00:00:00.000Z',
    }),
  ];

  it('輸出已拆好嘅商戶、分類、到期日、優惠重點同隱藏數目', () => {
    const payload = buildJetsoPayload(
      { dealsHistory, jetso: [], todayDate: '2026-12-02', updatedAt: '' },
      TODAY
    );
    expect(payload.date).toBe('2026-12-02');
    expect(payload.expiredHidden).toBe(1);
    expect(payload.deals).toHaveLength(2);

    const watsons = payload.deals.find((d) => d.merchant === '屈臣氏')!;
    expect(watsons.title).toBe('自家品牌日');
    expect(watsons.endsOn).toBe('2026-12-02');
    expect(watsons.expiryLabel).toBe('今日最後');
    expect(watsons.highlight).toBe('3件88折');
    expect(watsons.discountPercent).toBe(12);

    const mcd = payload.deals.find((d) => d.merchant === '麥當勞')!;
    expect(mcd.endsOn).toBeNull();
    expect(mcd.category).toBe('飲食');
  });

  it('未有累積資料時用今日 RSS 項目頂住', () => {
    const payload = buildJetsoPayload(
      {
        dealsHistory: [],
        jetso: [
          {
            title: '7-Eleven：$10一口價（至15/12）',
            link: 'https://www.jetsoclub.com/a.html',
            pubDate: '2026-12-02T01:00:00.000Z',
            content: '',
          },
        ],
        todayDate: '2026-12-02',
        updatedAt: '',
      },
      TODAY
    );
    expect(payload.deals).toHaveLength(1);
    expect(payload.deals[0].merchant).toBe('7-Eleven');
    expect(payload.deals[0].endsOn).toBe('2026-12-15');
  });
});
