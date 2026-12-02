import { test, expect, type Page } from '@playwright/test';

const TAB_LABEL: Record<string, { desktop: string; mobile: string; heading: string }> = {
  spread: { desktop: '差價榜', mobile: '差價', heading: '今日差價榜' },
  drops: { desktop: '今日跌價', mobile: '跌價', heading: '今日跌價' },
  jetso: { desktop: '優惠情報', mobile: '優惠', heading: '優惠情報' },
  compare: { desktop: '價格比較', mobile: '格價', heading: '超市價格比較' },
};

function isMobile(projectName: string) {
  return projectName === 'mobile-390';
}

/** 價格比較表只在 1280px 以上出現，以下用貨品卡 */
function showsTable(projectName: string) {
  return projectName === 'desktop-1440';
}

async function openTab(page: Page, projectName: string, key: keyof typeof TAB_LABEL) {
  const label = isMobile(projectName) ? TAB_LABEL[key].mobile : TAB_LABEL[key].desktop;
  await page.getByRole('button', { name: label, exact: true }).click();
}

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function gotoHome(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('result-count')).toBeVisible({ timeout: 25_000 });
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - doc.clientWidth;
  });
  expect(overflow, '頁面唔應該有橫向溢出').toBeLessThanOrEqual(1);
}

test.describe('香港今日著數 · 升級版', () => {
  test('首頁載入：英雄區、資料、冇 console error、冇橫向溢出', async ({ page }, testInfo) => {
    const errors = watchErrors(page);
    await gotoHome(page);

    await expect(page.getByRole('heading', { name: '智能購物籃最佳化' })).toBeVisible();
    await expect(page.getByTestId('savings-amount')).toContainText('HK$');
    await expect(page.getByTestId('result-count')).toContainText('件貨品');

    await expectNoHorizontalOverflow(page);

    // 等埋 history / jetso 背景載入，確保冇延遲錯誤
    await page.waitForTimeout(800);
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
    expect(testInfo.project.name).toBeTruthy();
  });

  test('比較表（桌面）或貨品卡（手機）顯示貨品', async ({ page }, testInfo) => {
    await gotoHome(page);

    if (!showsTable(testInfo.project.name)) {
      await expect(page.getByTestId('product-card').first()).toBeVisible();
      await expect(page.getByTestId('price-table')).toBeHidden();
      const cards = await page.getByTestId('product-card').count();
      expect(cards).toBeGreaterThan(5);
    } else {
      await expect(page.getByTestId('price-table')).toBeVisible();
      const rows = await page.getByTestId('product-row').count();
      expect(rows).toBeGreaterThan(10);
      await expect(page.getByTestId('product-row').first()).toContainText('最低價');
    }
  });

  test('搜尋：中文關鍵字同英文關鍵字都搵到', async ({ page }, testInfo) => {
    await gotoHome(page);
    const before = await page.getByTestId('result-count').innerText();

    await page.getByTestId('search-input').fill('牛奶');
    await expect(page.getByTestId('result-count')).not.toHaveText(before);
    const milkCount = await page.getByTestId('result-count').innerText();
    expect(milkCount).toMatch(/\d+/);

    const firstVisible = showsTable(testInfo.project.name)
      ? page.getByTestId('product-row').first()
      : page.getByTestId('product-card').first();
    await expect(firstVisible).toContainText('牛奶');

    await page.getByTestId('search-input').fill('milk');
    await expect(page.getByTestId('result-count')).toContainText('件貨品');
    expect(await page.getByTestId('result-count').innerText()).not.toMatch(/^共 0/);

    await page.getByTestId('search-input').fill('zzzz-no-such-product');
    await expect(page.getByText('搵唔到符合嘅貨品')).toBeVisible();
  });

  test('加入貨品 → 購物清單計出總額', async ({ page }) => {
    await gotoHome(page);

    await page
      .getByRole('button', { name: /加入 .* 到購物清單/ })
      .first()
      .click();

    await expect(page.getByTestId('basket-count')).toHaveText('1');

    await page.getByTestId('open-basket').click();
    const dialog = page.getByRole('dialog', { name: '購物清單' });
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('basket-split-total')).toContainText('HK$');
    const total = await page.getByTestId('basket-split-total').innerText();
    expect(total).not.toContain('0.00');
    await expect(page.getByTestId('basket-line')).toHaveCount(1);
  });

  test('示範購物籃：自動分店並顯示慳錢金額', async ({ page }) => {
    const errors = watchErrors(page);
    await gotoHome(page);
    await page.getByTestId('demo-basket').click();

    const dialog = page.getByRole('dialog', { name: '購物清單' });
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('basket-savings')).toBeVisible();

    const savingsText = await page.getByTestId('basket-savings').innerText();
    const savings = Number.parseFloat(savingsText.replace(/[^\d.]/g, ''));
    expect(savings).toBeGreaterThan(0);

    const lines = await page.getByTestId('basket-line').count();
    expect(lines).toBeGreaterThanOrEqual(4);

    // 數量加減會更新總額
    const totalBefore = await page.getByTestId('basket-split-total').innerText();
    await page.getByRole('button', { name: /增加 / }).first().click();
    await expect(page.getByTestId('basket-split-total')).not.toHaveText(totalBefore);
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });

  test('差價榜、跌價、優惠情報都有內容', async ({ page }, testInfo) => {
    const errors = watchErrors(page);
    await gotoHome(page);

    await openTab(page, testInfo.project.name, 'spread');
    await expect(page.getByRole('heading', { name: '今日差價榜' })).toBeVisible();
    await expect(page.getByText('全場最大差價')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await openTab(page, testInfo.project.name, 'drops');
    await expect(page.getByRole('heading', { name: '今日跌價' })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await openTab(page, testInfo.project.name, 'jetso');
    await expect(page.getByRole('heading', { name: '優惠情報' })).toBeVisible();
    const cards = page.getByTestId('jetso-list').locator('li');
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(3);
    await expectNoHorizontalOverflow(page);

    await openTab(page, testInfo.project.name, 'compare');
    await expect(page.getByTestId('result-count')).toBeVisible();

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });

  test('購物清單會保存喺 localStorage', async ({ page }) => {
    await gotoHome(page);
    await page
      .getByRole('button', { name: /加入 .* 到購物清單/ })
      .first()
      .click();
    await expect(page.getByTestId('basket-count')).toHaveText('1');

    await page.reload();
    await expect(page.getByTestId('basket-count')).toHaveText('1', { timeout: 25_000 });
  });
});
