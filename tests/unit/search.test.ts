import { describe, expect, it } from 'vitest';
import { buildSearchIndex, matchesQuery, normalize } from '@/lib/search';
import { PRODUCTS } from '../fixtures';

const index = buildSearchIndex(PRODUCTS);

describe('normalize', () => {
  it('去空格、標點、轉細楷，全形轉半形', () => {
    expect(normalize(' 維他 全脂牛奶 1公升 ')).toBe('維他全脂牛奶1公升');
    expect(normalize('ＶＩＴＡ ＭＩＬＫ')).toBe('vitamilk');
  });
});

describe('matchesQuery', () => {
  it('搵到中文貨品名', () => {
    expect(matchesQuery(PRODUCTS[0], '牛奶', index)).toBe(true);
    expect(matchesQuery(PRODUCTS[0], '香米', index)).toBe(false);
  });

  it('搵到品牌', () => {
    expect(matchesQuery(PRODUCTS[1], '嘉頓', index)).toBe(true);
  });

  it('英文分類關鍵字（milk / bread / rice）', () => {
    expect(matchesQuery(PRODUCTS[0], 'milk', index)).toBe(true);
    expect(matchesQuery(PRODUCTS[1], 'bread', index)).toBe(true);
    expect(matchesQuery(PRODUCTS[4], 'rice', index)).toBe(true);
  });

  it('品牌英文別名（vita → 維他）', () => {
    expect(matchesQuery(PRODUCTS[0], 'vita', index)).toBe(true);
  });

  it('多個關鍵字要全部命中', () => {
    expect(matchesQuery(PRODUCTS[0], '牛奶 維他', index)).toBe(true);
    expect(matchesQuery(PRODUCTS[0], '牛奶 嘉頓', index)).toBe(false);
  });

  it('空查詢當全部命中', () => {
    expect(matchesQuery(PRODUCTS[0], '', index)).toBe(true);
    expect(matchesQuery(PRODUCTS[0], '   ', index)).toBe(true);
  });
});
