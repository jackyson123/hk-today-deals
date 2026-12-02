import { describe, expect, it } from 'vitest';
import { decodeDataset, decodeHistory, decodeJetso } from '@/lib/decode';

describe('decodeDataset', () => {
  it('將精簡陣列還原成貨品', () => {
    const dataset = decodeDataset({
      date: '2026-12-02',
      updatedAt: '2026-12-02T00:00:00.000Z',
      updatedAtHKT: '2/12/2026 上午8:00:00',
      stores: ['PARKNSHOP', 'WELLCOME'],
      categories: ['奶類及乳製品 / 大豆製品 / 蛋類'],
      brands: ['維他'],
      offerTexts: ['買2件$12.00'],
      items: [
        ['P1', 0, '維他奶 250毫升', 0, [[0, 550], [1, 500]], [[1, 0]]],
      ],
    });

    expect(dataset.products).toHaveLength(1);
    expect(dataset.products[0]).toEqual({
      code: 'P1',
      brand: '維他',
      name: '維他奶 250毫升',
      category: '奶類及乳製品 / 大豆製品 / 蛋類',
      prices: [
        { store: 'PARKNSHOP', cents: 550 },
        { store: 'WELLCOME', cents: 500 },
      ],
      offers: [{ store: 'WELLCOME', text: '買2件$12.00' }],
    });
  });

  it('跳過無效嘅超市索引', () => {
    const dataset = decodeDataset({
      date: '2026-12-02',
      updatedAt: '',
      updatedAtHKT: '',
      stores: ['PARKNSHOP'],
      categories: [],
      brands: [],
      offerTexts: [],
      items: [['P1', 0, '貨品', 0, [[0, 550], [99, 400]], []]],
    });
    expect(dataset.products[0].prices).toEqual([{ store: 'PARKNSHOP', cents: 550 }]);
  });
});

describe('decodeHistory', () => {
  it('還原昨日價格同 7 日走勢', () => {
    const history = decodeHistory({
      dates: ['2026-12-02', '2026-12-01'],
      stores: ['PARKNSHOP', 'WELLCOME'],
      prev: { P1: [[0, 550], [1, 500]] },
      series: { P1: [[0, 500, 1], [1, 550, 0]] },
    });

    expect(history.prev.P1).toEqual([
      { store: 'PARKNSHOP', cents: 550 },
      { store: 'WELLCOME', cents: 500 },
    ]);
    expect(history.series.P1).toEqual([
      { dayIndex: 0, cents: 500, store: 'WELLCOME' },
      { dayIndex: 1, cents: 550, store: 'PARKNSHOP' },
    ]);
  });
});

describe('decodeJetso', () => {
  it('原樣回傳優惠清單', () => {
    const items = decodeJetso({ items: [{ title: 'a', link: 'b', pubDate: 'c', content: 'd' }] });
    expect(items).toHaveLength(1);
  });
});
