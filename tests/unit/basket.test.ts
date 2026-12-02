import { describe, expect, it } from 'vitest';
import { cheapestLine, summarizeBasket } from '@/lib/basket';
import { PRODUCTS, STORE_ORDER, productMap } from '../fixtures';

const products = productMap();

describe('cheapestLine', () => {
  it('揀單價最低嘅超市', () => {
    const line = cheapestLine(PRODUCTS[0], 1, STORE_ORDER);
    expect(line).toMatchObject({ store: 'JASONS', unitCents: 1350, costCents: 1350 });
  });

  it('比較嘅係實付總額（計埋多件優惠），唔係單價', () => {
    // P4：PARKNSHOP $10.50 買2件慳$4 → $17.00；WELLCOME $10.00 買2件$18 → $18.00
    const line = cheapestLine(PRODUCTS[3], 2, STORE_ORDER);
    expect(line).toMatchObject({
      store: 'PARKNSHOP',
      costCents: 1700,
      savedCents: 400,
    });
  });

  it('冇貨或數量 0 回 null', () => {
    expect(cheapestLine(PRODUCTS[0], 0)).toBeNull();
  });
});

describe('summarizeBasket', () => {
  it('計出分開買、最平單一超市同節省金額', () => {
    const summary = summarizeBasket(
      [
        { code: 'P1', qty: 1 },
        { code: 'P2', qty: 1 },
        { code: 'P3', qty: 1 },
      ],
      products,
      STORE_ORDER
    );

    expect(summary.itemCount).toBe(3);
    expect(summary.unitCount).toBe(3);
    expect(summary.splitTotalCents).toBe(1350 + 1000 + 2150);
    expect(summary.storesUsed).toBe(3);

    const parknshop = summary.storeTotals.find((s) => s.store === 'PARKNSHOP');
    const wellcome = summary.storeTotals.find((s) => s.store === 'WELLCOME');
    const jasons = summary.storeTotals.find((s) => s.store === 'JASONS');

    expect(parknshop).toMatchObject({ totalCents: 4940, covered: 3, complete: true });
    expect(wellcome).toMatchObject({ totalCents: 4740, covered: 3, complete: true });
    expect(jasons).toMatchObject({ covered: 1, missing: 2, complete: false });

    expect(summary.bestSingle).toMatchObject({ store: 'WELLCOME', totalCents: 4740 });
    expect(summary.savingsCents).toBe(240);
    expect(summary.savingsPct).toBeCloseTo((240 / 4740) * 100, 5);
  });

  it('全部都在同一間最抵時，節省為 0 但仍然計出多件優惠', () => {
    const summary = summarizeBasket([{ code: 'P4', qty: 2 }], products, STORE_ORDER);
    expect(summary.splitTotalCents).toBe(1700);
    expect(summary.bestSingle).toMatchObject({ store: 'PARKNSHOP', totalCents: 1700 });
    expect(summary.savingsCents).toBe(0);
    expect(summary.offerSavingCents).toBe(400);
  });

  it('冇單一超市齊貨時唔會報錯，bestSingle 為 null', () => {
    const onlyJasons = { ...PRODUCTS[0], prices: [{ store: 'JASONS', cents: 1350 }] };
    const onlyAeon = { ...PRODUCTS[4], prices: [{ store: 'AEON', cents: 10900 }] };
    const splitOnly = new Map([
      ['X', onlyJasons],
      ['Y', onlyAeon],
    ]);

    const summary = summarizeBasket(
      [
        { code: 'X', qty: 1 },
        { code: 'Y', qty: 1 },
      ],
      splitOnly,
      STORE_ORDER
    );

    expect(summary.bestSingle).toBeNull();
    expect(summary.savingsCents).toBe(0);
    expect(summary.splitTotalCents).toBe(1350 + 10900);
  });

  it('忽略唔存在嘅貨品代碼', () => {
    const summary = summarizeBasket(
      [
        { code: 'NOPE', qty: 2 },
        { code: 'P2', qty: 1 },
      ],
      products,
      STORE_ORDER
    );
    expect(summary.itemCount).toBe(1);
    expect(summary.splitTotalCents).toBe(1000);
  });

  it('空購物籃各項為 0', () => {
    const summary = summarizeBasket([], products, STORE_ORDER);
    expect(summary).toMatchObject({
      itemCount: 0,
      unitCount: 0,
      splitTotalCents: 0,
      savingsCents: 0,
      bestSingle: null,
    });
  });
});
