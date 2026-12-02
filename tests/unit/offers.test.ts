import { describe, expect, it } from 'vitest';
import { costForQuantity, offerLabel, parseOffer } from '@/lib/offers';

describe('parseOffer', () => {
  it('認得「買2件$12.00」組合價', () => {
    const offer = parseOffer('買2件$12.00');
    expect(offer).toMatchObject({ kind: 'bundle', buy: 2, bundleCents: 1200 });
  });

  it('認得「買2件慳$4.00」折扣', () => {
    const offer = parseOffer('買2件慳$4.00');
    expect(offer).toMatchObject({ kind: 'discount', buy: 2, discountCents: 400 });
  });

  it('認得「買1送1」', () => {
    const offer = parseOffer('買1送1');
    expect(offer).toMatchObject({ kind: 'bogo', buy: 1, free: 1 });
  });

  it('支援全形數字同空格', () => {
    expect(parseOffer('買 ２ 件 $ １２.００')).toMatchObject({
      kind: 'bundle',
      buy: 2,
      bundleCents: 1200,
    });
  });

  it('認唔到就回 null，唔會亂估', () => {
    expect(parseOffer('會員價')).toBeNull();
    expect(parseOffer('')).toBeNull();
  });
});

describe('costForQuantity', () => {
  it('未夠件數時照單件價計', () => {
    const cost = costForQuantity(1000, 1, '買2件$18.00');
    expect(cost.totalCents).toBe(1000);
    expect(cost.applied).toBe(false);
  });

  it('組合價：2 件 $18，買 3 件 = 18 + 10', () => {
    const cost = costForQuantity(1000, 3, '買2件$18.00');
    expect(cost.totalCents).toBe(2800);
    expect(cost.savedCents).toBe(200);
    expect(cost.applied).toBe(true);
  });

  it('折扣：買 2 件減 $4，買 4 件減兩次', () => {
    const cost = costForQuantity(1050, 4, '買2件慳$4.00');
    expect(cost.totalCents).toBe(3400);
    expect(cost.savedCents).toBe(800);
  });

  it('買一送一：4 件只收 2 件錢', () => {
    const cost = costForQuantity(2000, 4, '買1送1');
    expect(cost.totalCents).toBe(4000);
    expect(cost.savedCents).toBe(4000);
  });

  it('組合價貴過原價時唔會套用（防止資料出錯）', () => {
    const cost = costForQuantity(500, 2, '買2件$12.00');
    expect(cost.totalCents).toBe(1000);
    expect(cost.applied).toBe(false);
  });

  it('冇優惠字句時就係單價乘數量', () => {
    expect(costForQuantity(1590, 3).totalCents).toBe(4770);
    expect(costForQuantity(1590, 3, null).applied).toBe(false);
  });

  it('數量 0 或負數回 0', () => {
    expect(costForQuantity(1000, 0).totalCents).toBe(0);
    expect(costForQuantity(1000, -3).totalCents).toBe(0);
  });
});

describe('offerLabel', () => {
  it('砌出簡短標籤', () => {
    expect(offerLabel('買2件$12.00')).toBe('買2件 $12.00');
    expect(offerLabel('買2件慳$4.00')).toBe('買2件慳 $4.00');
    expect(offerLabel('買1送1')).toBe('買1送1');
    expect(offerLabel('會員價')).toBeNull();
  });
});
