import { describe, expect, it } from 'vitest';
import {
  buildCatalog,
  catalogFromJetso,
  catalogStats,
  categoryFacets,
  expiryLabel,
  hkToday,
  merchantFacets,
  parseDealDates,
  parseHighlight,
  searchCatalog,
  sortCatalog,
  toCatalogDeal,
  type RawDeal,
} from '@/lib/dealsCatalog';

/** 用真實 hk-deals 資料（2026-12-02 由 hk-deals-4 抽出）做 fixture */
export const TODAY = hkToday(new Date('2026-12-02T04:30:00Z')); // 香港時間 12:30

function raw(overrides: Partial<RawDeal> & { title: string }): RawDeal {
  return {
    id: overrides.id ?? overrides.title,
    merchant: 'Jetso Club 著數俱樂部',
    category: '生活',
    description: null,
    discount_percent: null,
    area: '全香港',
    starts_at: null,
    expires_at: null,
    deal_url: 'https://www.jetsoclub.com/2026/12/deal.html',
    source_url: 'https://feeds2.feedburner.com/jetsoclub',
    source_name: 'Jetso Club 著數俱樂部',
    updated_at: '2026-12-02T00:53:34+00:00',
    ...overrides,
  };
}

describe('hkToday', () => {
  it('用香港時間計今日（UTC 16:00 已經係第二日）', () => {
    expect(hkToday(new Date('2026-12-02T04:30:00Z'))).toEqual({
      year: 2026,
      month: 12,
      day: 2,
      iso: '2026-12-02',
    });
    expect(hkToday(new Date('2026-12-01T16:30:00Z')).iso).toBe('2026-12-02');
  });
});

describe('parseDealDates', () => {
  it('拆「至D/M」到期日', () => {
    expect(parseDealDates('大家樂：火鍋堅料大折日（至30/11）', TODAY).endsOn).toBe('2026-11-30');
  });

  it('單一日（1/12）當作只限當日', () => {
    expect(parseDealDates('屈臣氏：自家品牌日 3件88折（1/12）', TODAY).endsOn).toBe('2026-12-01');
  });

  it('跨月範圍取最後一日', () => {
    const parsed = parseDealDates('Re:echo：冬日旅遊露營裝備開倉 低至3折（30/11-27/12）', TODAY);
    expect(parsed.endsOn).toBe('2026-12-27');
    expect(parsed.startsOn).toBe('2026-11-30');
  });

  it('同月範圍 2-7/12', () => {
    const parsed = parseDealDates('IMAGINEX Group Bazaar Sale 低至1折（2-7/12）', TODAY);
    expect(parsed.endsOn).toBe('2026-12-07');
    expect(parsed.startsOn).toBe('2026-12-02');
  });

  it('多段日期取最後一段（至22/11、27-29/11）', () => {
    expect(
      parseDealDates('3COINS：新界東首店 - THE WAI店 新張限定禮遇（至22/11、27-29/11）', TODAY).endsOn
    ).toBe('2026-11-29');
    expect(
      parseDealDates('譚仔雲南米線：晚市 兩碗招牌過橋米線 $99起（18-20/11、23-24/11）', TODAY).endsOn
    ).toBe('2026-11-24');
  });

  it('12 月見到「至31/1」＝ 下年 1 月 31 日', () => {
    expect(parseDealDates('大家樂：茶市學生 惠顧滿$30 即減$3（至31/1）', TODAY).endsOn).toBe('2027-01-31');
    expect(parseDealDates('百佳超市：低至1折 印花換購 WMF不銹鋼廚具系列（至25/2）', TODAY).endsOn).toBe(
      '2027-02-25'
    );
  });

  it('不存在的日子（31/11）夾返月尾', () => {
    expect(parseDealDates('AEON：嘩！心動價！（至31/11）', TODAY).endsOn).toBe('2026-11-30');
  });

  it('「D/M起」＝ 只有開始日', () => {
    const parsed = parseDealDates('麥當勞：Pokémon美食 第二浪（1/12起）', TODAY);
    expect(parsed.startsOn).toBe('2026-12-01');
    expect(parsed.endsOn).toBeNull();
  });

  it('週期性優惠記低「逢星期二」', () => {
    const parsed = parseDealDates('魚尚：魚尚日 半額（12月 逢星期二）', TODAY);
    expect(parsed.recurring).toContain('逢星期二');
    expect(parsed.endsOn).toBeNull();
    expect(parseDealDates('半島漁港：週末晚市超值優惠（星期六日）', TODAY).recurring).toBe('逢週末');
  });

  it('完全冇日子就全部 null', () => {
    expect(parseDealDates('Pizza Hut：日日買1送1', TODAY)).toEqual({
      endsOn: null,
      startsOn: null,
      recurring: null,
    });
  });
});

describe('parseHighlight', () => {
  it.each([
    ['Pizza Hut：日日買1送1', '買1送1', null],
    ['屈臣氏：自家品牌日 3件88折（1/12）', '3件88折', 12],
    ['Re:echo：冬日旅遊露營裝備開倉 低至3折（30/11-27/12）', '低至3折', 70],
    ['奇華餅家：切肉臘腸/鴨膶腸 8折優惠（至23/11）', '8折', 20],
    ['魚尚：魚尚日 半額（12月 逢星期二）', '半價', 50],
    ['大家樂：晚市 兩碗招牌過橋米線 $99起（18-20/11、23-24/11）', '$99起', null],
    ['龍寶酒家：波士頓龍蝦 $88/隻', '$88', null],
  ])('%s → %s', (title, highlight, discount) => {
    expect(parseHighlight(title)).toEqual({ highlight, discountPercent: discount });
  });

  it('冇優惠字眼就 null', () => {
    expect(parseHighlight('聖安娜：新產品 雪山叉燒包')).toEqual({ highlight: null, discountPercent: null });
  });
});

describe('toCatalogDeal', () => {
  it('拆走「商戶：」、清乾淨標題、計尚餘日數', () => {
    const deal = toCatalogDeal(raw({ title: '大家樂：火鍋堅料大折日（至30/11）', updated_at: '2026-12-01T00:00:00+00:00' }), TODAY)!;
    expect(deal.merchant).toBe('大家樂');
    expect(deal.merchants).toEqual(['大家樂']);
    expect(deal.title).toBe('火鍋堅料大折日');
    expect(deal.endsOn).toBe('2026-11-30');
    expect(deal.daysLeft).toBe(-2);
  });

  it('標題尾巴嘅重點唔再重複，醒目標籤移到 badge', () => {
    const deal = toCatalogDeal(raw({ title: '屈臣氏：自家品牌日 3件88折（1/12）' }), TODAY)!;
    expect(deal.title).toBe('自家品牌日');
    expect(deal.highlight).toBe('3件88折');
    expect(deal.discountPercent).toBe(12);

    const event = toCatalogDeal(raw({ title: '名牌時裝及品味生活展 低至1折（2-7/12）' }), TODAY)!;
    expect(event.title).toBe('名牌時裝及品味生活展');
    expect(event.highlight).toBe('低至1折');
  });

  it('標題本身就係重點就保留全文、收起重複 badge', () => {
    const deal = toCatalogDeal(raw({ title: 'Pizza Hut：日日買1送1' }), TODAY)!;
    expect(deal.title).toBe('日日買1送1');
    expect(deal.highlight).toBeNull();
  });

  it('冇冒號嘅超市標題都用白名單認得商戶', () => {
    const hk = toCatalogDeal(raw({ title: '惠康超級市場最新優惠（1/12）' }), TODAY)!;
    expect(hk.merchant).toBe('惠康');
    expect(hk.title).toBe('最新優惠');
    expect(hk.endsOn).toBe('2026-12-01');

    const parkn = toCatalogDeal(raw({ title: '百佳超級市場最新優惠（2/12）' }), TODAY)!;
    expect(parkn.merchant).toBe('百佳');
    expect(parkn.title).toBe('最新優惠');
  });

  it('品牌本身有冒號（Re:echo）唔會被斬錯', () => {
    const deal = toCatalogDeal(raw({ title: 'Re:echo：行山裝備開倉 低至1折（至29/11）' }), TODAY)!;
    expect(deal.merchant).toBe('Re:echo');
    expect(deal.title).toBe('行山裝備開倉');
    expect(deal.highlight).toBe('低至1折');
  });

  it('多商戶拆開做 merchants', () => {
    const deal = toCatalogDeal(raw({ title: '樓上 / 位元堂：最新優惠（29/11）' }), TODAY)!;
    expect(deal.merchant).toBe('樓上 · 位元堂');
    expect(deal.merchants).toEqual(['樓上', '位元堂']);
  });

  it('麥當勞 App 同麥當勞歸埋同一個商戶', () => {
    expect(toCatalogDeal(raw({ title: '麥當勞App：最新優惠（23/11起）' }), TODAY)!.merchants).toEqual(['麥當勞']);
    expect(toCatalogDeal(raw({ title: '麥當勞APP：全新「脆薯餅套票」$100/8塊脆薯餅' }), TODAY)!.merchants).toEqual([
      '麥當勞',
    ]);
  });

  it('DB 有 expires_at / discount_percent 就用 DB 嘅', () => {
    const deal = toCatalogDeal(
      raw({ title: '永安百貨：健康及個人護理用品（至30/11）', expires_at: '2026-12-20', discount_percent: 35 }),
      TODAY
    )!;
    expect(deal.endsOn).toBe('2026-12-20');
    expect(deal.discountPercent).toBe(35);
  });

  it('冇商戶嘅活動都照顯示', () => {
    const deal = toCatalogDeal(raw({ title: '第六屆香港國際美食巡禮（26-30/11）', category: '飲食' }), TODAY)!;
    expect(deal.merchant).toBe('');
    expect(deal.title).toBe('第六屆香港國際美食巡禮');
    expect(deal.endsOn).toBe('2026-11-30');
  });

  it('空白標題回 null', () => {
    expect(toCatalogDeal(raw({ title: '   ' }), TODAY)).toBeNull();
  });
});

describe('buildCatalog', () => {
  const rows: RawDeal[] = [
    raw({ id: 'a', title: '大家樂：火鍋堅料大折日（至30/11）', updated_at: '2026-12-01T00:00:00+00:00' }),
    raw({ id: 'b', title: '屈臣氏：自家品牌日 3件88折（1/12）', updated_at: '2026-12-02T00:53:00+00:00' }),
    raw({ id: 'c', title: '百佳超市：易賞錢會員 12月份優惠券（至31/12）', updated_at: '2026-12-01T13:00:00+00:00' }),
    raw({ id: 'd', title: 'Pizza Hut：日日買1送1', updated_at: '2026-11-20T00:00:00+00:00' }),
    raw({ id: 'e', title: '壽司郎：新主菜單商品（2/12起）', updated_at: '2026-12-02T00:52:00+00:00' }),
    raw({ id: 'f', title: '魚尚：魚尚日 半額（12月 逢星期二）', category: '飲食', updated_at: '2026-12-02T00:51:00+00:00' }),
  ];

  it('剔走過期、保留長期／今日開始嘅優惠', () => {
    const { deals, expiredCount } = buildCatalog(rows, TODAY);
    expect(deals.map((d) => d.id)).not.toContain('a');
    expect(deals.map((d) => d.id)).not.toContain('b');
    expect(deals.map((d) => d.id)).toContain('c');
    expect(deals.map((d) => d.id)).toContain('d');
    expect(deals.map((d) => d.id)).toContain('e');
    expect(expiredCount).toBe(2);
  });

  it('按更新時間新→舊排，updatedAt 係最新嗰個', () => {
    const { deals, updatedAt } = buildCatalog(rows, TODAY);
    expect(deals[0].id).toBe('e');
    expect(deals[0].updatedAt).toBe('2026-12-02T00:52:00+00:00');
    expect(updatedAt).toBe('2026-12-02T00:53:00+00:00');
  });

  it('全公司過期就回空目錄', () => {
    const { deals, expiredCount } = buildCatalog([rows[0]], TODAY);
    expect(deals).toEqual([]);
    expect(expiredCount).toBe(1);
  });

  it('同一篇優惠重覆匯入只留一條', () => {
    const { deals } = buildCatalog(
      [
        raw({ id: 'x1', title: 'OK便利店：限時優惠（2-6/12）', updated_at: '2026-12-01T00:00:00+00:00' }),
        raw({ id: 'x2', title: 'OK便利店：限時優惠（至6/12）', updated_at: '2026-12-02T00:00:00+00:00' }),
      ],
      TODAY
    );
    expect(deals).toHaveLength(1);
    expect(deals[0].id).toBe('x2'); // 最新嗰條
  });
});

describe('facets / search / sort', () => {
  const rows: RawDeal[] = [
    raw({ id: '1', title: '屈臣氏：星期三樂賞日（2/12）', category: '生活' }),
    raw({ id: '2', title: '萬寧：星期三氹氹你 優惠大放送（2/12）', category: '生活' }),
    raw({ id: '3', title: '大家樂：Club100開心星期二 $99（2/12）', category: '飲食' }),
    raw({ id: '4', title: 'MTR Mobile：港鐵即時賞（2/12）', category: '交通' }),
    raw({ id: '5', title: '百佳超級市場最新優惠（2/12）', category: '生活' }),
    raw({ id: '6', title: '惠康超級市場最新優惠（2/12）', category: '生活' }),
  ];
  const { deals } = buildCatalog(rows, TODAY);

  it('分類 facet 有數目同固定次序', () => {
    const facets = categoryFacets(deals);
    expect(facets).toEqual([
      { name: '飲食', count: 1 },
      { name: '交通', count: 1 },
      { name: '生活', count: 4 },
    ]);
  });

  it('商戶 facet 只列重複出現嘅商戶，多商戶分開計', () => {
    const many = buildCatalog(
      [...rows, raw({ id: '7', title: '屈臣氏 / 萬寧：最新優惠（2/12）' })],
      TODAY
    ).deals;
    const facets = merchantFacets(many);
    expect(facets.find((f) => f.name === '屈臣氏')?.count).toBe(2);
    expect(facets.find((f) => f.name === '萬寧')?.count).toBe(2);
    expect(facets.find((f) => f.name === '大家樂')).toBeUndefined();
  });

  it('搜尋商戶、標題、分類，多個關鍵字要全中', () => {
    expect(searchCatalog(deals, '屈臣氏').map((d) => d.id)).toEqual(['1']);
    expect(searchCatalog(deals, '港鐵').map((d) => d.id)).toEqual(['4']);
    expect(searchCatalog(deals, '大家樂 99').map((d) => d.id)).toEqual(['3']);
    expect(searchCatalog(deals, '大家樂 壽司郎')).toEqual([]);
    expect(searchCatalog(deals, '  ')).toHaveLength(deals.length);
  });

  it('排序：就快完 → 最早到期排前，冇到期日排最後', () => {
    const withLong = buildCatalog([...rows, raw({ id: '8', title: 'Pizza Hut：日日買1送1' })], TODAY).deals;
    const sorted = sortCatalog(withLong, 'ending');
    expect(sorted[sorted.length - 1].id).toBe('8'); // 冇到期日
    const ends = sorted.slice(0, -1).map((deal) => deal.endsOn);
    expect(ends).toEqual([...ends].sort());
    expect(ends.every((end) => end === '2026-12-02')).toBe(true);
  });

  it('排序：折扣最大', () => {
    const sorted = sortCatalog(deals, 'discount');
    expect(sorted[0].id).toBe('1'); // 3件88折 有 discount？冇 → 全部 null 時保持穩定
    expect(sorted).toHaveLength(deals.length);
  });

  it('統計：總數、商戶數、3 日內到期', () => {
    const stats = catalogStats(deals);
    expect(stats.total).toBe(6);
    expect(stats.merchants).toBe(6);
    expect(stats.endingSoon).toBe(6);
  });
});

describe('expiryLabel', () => {
  const label = (title: string) => expiryLabel(buildCatalog([raw({ title })], TODAY).deals[0] ?? toCatalogDeal(raw({ title }), TODAY)!);

  it('今日最後 / 聽日完 / 尚餘 N 日 / 至 M月D日', () => {
    expect(label('X：優惠（2/12）')).toBe('今日最後');
    expect(label('X：優惠（3/12）')).toBe('聽日完');
    expect(label('X：優惠（至5/12）')).toBe('尚餘 3 日');
    expect(label('X：優惠（至31/12）')).toBe('至 12月31日');
  });

  it('冇到期日就用週期或者 null', () => {
    expect(label('魚尚：魚尚日 半額（12月 逢星期二）')).toBe('逢星期二');
    expect(label('Pizza Hut：日日買1送1')).toBeNull();
  });
});

describe('catalogFromJetso（後備）', () => {
  it('將 RSS 項目轉成卡片資料', () => {
    const deals = catalogFromJetso(
      [
        {
          title: '7-Eleven：今期限定 $10 一口價（至1/12）',
          link: 'https://www.jetsoclub.com/2026/12/7-11.html',
          pubDate: '2026-12-02T01:00:00.000Z',
          content: '買任何兩件指定產品 $10。',
        },
        { title: '', link: 'https://example.com', pubDate: '', content: '' },
      ],
      TODAY
    );
    expect(deals).toHaveLength(1);
    expect(deals[0].merchant).toBe('7-Eleven');
    expect(deals[0].source).toBe('Jetso Club');
    expect(deals[0].url).toBe('https://www.jetsoclub.com/2026/12/7-11.html');
    expect(deals[0].summary).toBe('買任何兩件指定產品 $10。');
    expect(deals[0].updatedAt).toBe('2026-12-02T01:00:00.000Z');
  });
});
