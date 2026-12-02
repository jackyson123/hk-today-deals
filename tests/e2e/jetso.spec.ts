import { expect, test, type Page } from '@playwright/test';
import { buildCatalog, hkToday } from '../../lib/dealsCatalog';

/**
 * 「優惠情報」＝ build 時由 dealsHistory 整理出嚟嘅靜態目錄（public/data/derived/jetso.json）。
 * 測試用 route mock 餵固定資料，避免受每日真實資料影響；另有一個 case 測後備模式。
 */

function isMobile(projectName: string) {
  return projectName === 'mobile-390';
}

async function openJetso(page: Page, projectName: string) {
  await page.getByRole('button', { name: isMobile(projectName) ? '優惠' : '優惠情報', exact: true }).click();
  await expect(page.getByRole('heading', { name: '優惠情報' })).toBeVisible();
  await expect(page.getByTestId('jetso-panel')).toBeVisible();
}

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - doc.clientWidth;
  });
  expect(overflow, '頁面唔應該有橫向溢出').toBeLessThanOrEqual(1);
}

/** 今日 + offset，用香港時間，回傳「D/M」 */
function dm(offsetDays: number): string {
  const now = new Date();
  const hk = new Date(now.getTime() + 8 * 3600 * 1000);
  const base = new Date(Date.UTC(hk.getUTCFullYear(), hk.getUTCMonth(), hk.getUTCDate() + offsetDays));
  return `${base.getUTCDate()}/${base.getUTCMonth() + 1}`;
}

function isoStamp(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
}

function rawDeals() {
  return [
    // 過期（應該被隱藏）
    {
      id: 'expired-1',
      title: `大家樂：火鍋堅料大折日（至${dm(-5)}）`,
      category: '飲食',
      updated_at: isoStamp(30),
      deal_url: 'https://example.com/expired-1',
    },
    // 今日最後
    {
      id: 'today-1',
      title: `屈臣氏：自家品牌日 3件88折（${dm(0)}）`,
      category: '生活',
      updated_at: isoStamp(2),
      deal_url: 'https://example.com/today-1',
    },
    // 尚餘 3 日
    {
      id: 'soon-1',
      title: `7-Eleven：指定飲品 $7/杯（至${dm(3)}）`,
      category: '飲食',
      updated_at: isoStamp(3),
      deal_url: 'https://example.com/soon-1',
    },
    // 遠期
    {
      id: 'long-1',
      title: `百佳超市：易賞錢會員優惠券（至${dm(25)}）`,
      category: '購物',
      updated_at: isoStamp(4),
      deal_url: 'https://example.com/long-1',
    },
    // 冇日期
    {
      id: 'nodate-1',
      title: 'Pizza Hut：日日買1送1',
      category: '生活',
      updated_at: isoStamp(5),
      deal_url: 'https://example.com/nodate-1',
    },
    // 同一商戶第二條（用嚟測商戶篩選）
    {
      id: 'today-2',
      title: `屈臣氏：無門檻88折（至${dm(6)}）`,
      category: '生活',
      updated_at: isoStamp(9),
      deal_url: 'https://example.com/today-2',
    },
    // 週期性
    {
      id: 'weekly-1',
      title: '魚尚：魚尚日 半額（逢星期二）',
      category: '飲食',
      updated_at: isoStamp(6),
      deal_url: 'https://example.com/weekly-1',
    },
    // 多商戶
    {
      id: 'multi-1',
      title: `樓上 / 位元堂：最新優惠（至${dm(9)}）`,
      category: '生活',
      updated_at: isoStamp(7),
      deal_url: 'https://example.com/multi-1',
    },
    // 冇商戶嘅展銷
    {
      id: 'event-1',
      title: `名牌時裝及品味生活展 低至1折（${dm(-1)}-${dm(4)}）`,
      category: '購物',
      updated_at: isoStamp(8),
      deal_url: 'https://example.com/event-1',
    },
  ].map((row) => ({
    merchant: 'Jetso Club 著數俱樂部',
    description: null,
    discount_percent: null,
    area: '全香港',
    starts_at: null,
    expires_at: null,
    source_url: 'https://feeds2.feedburner.com/jetsoclub',
    source_name: 'Jetso Club 著數俱樂部',
    ...row,
  }));
}

const LIVE_COUNT = 8; // 9 行減 1 行過期

/** build-derived.js 會產生同一形狀嘅檔：{ date, updatedAt, expiredHidden, deals } */
function catalogPayload() {
  const today = hkToday();
  const { deals, expiredCount } = buildCatalog(rawDeals(), today);
  return {
    date: today.iso,
    updatedAt: isoStamp(2),
    expiredHidden: expiredCount,
    deals,
  };
}

async function mockCatalog(page: Page, payload: unknown = catalogPayload()) {
  await page.route('**/data/derived/jetso.json', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(payload),
    })
  );
}

test.describe('優惠情報 · 靜態優惠目錄', () => {
  test.beforeEach(async ({ page }) => {
    await mockCatalog(page);
    await page.goto('/');
    await expect(page.getByTestId('result-count')).toBeVisible({ timeout: 25_000 });
  });

  test('載入靜態優惠目錄、自動隱藏過期、冇 console error、冇橫向溢出', async ({ page }, testInfo) => {
    const errors = watchErrors(page);
    await openJetso(page, testInfo.project.name);

    await expect(page.getByTestId('jetso-source')).toContainText('優惠庫');
    await expect(page.getByTestId('jetso-total')).toHaveText(String(LIVE_COUNT));
    await expect(page.getByTestId('jetso-list').locator('li')).toHaveCount(LIVE_COUNT);
    await expect(page.getByTestId('jetso-count')).toContainText(String(LIVE_COUNT));

    // 過期嗰條唔會出現
    await expect(page.getByText('火鍋堅料大折日')).toHaveCount(0);

    // 卡片有拆好嘅商戶、到期標籤同優惠重點
    await expect(page.getByText('屈臣氏', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('今日最後').first()).toBeVisible();
    await expect(page.getByText('3件88折').first()).toBeVisible();
    await expect(page.getByText('買1送1').first()).toBeVisible();

    await expectNoHorizontalOverflow(page);

    if (testInfo.project.name === 'desktop-1440') {
      await page.screenshot({ path: '../../tmp/jetso-merged-desktop.png', fullPage: true });
    }
    if (testInfo.project.name === 'mobile-390') {
      await page.screenshot({ path: '../../tmp/jetso-merged-mobile.png', fullPage: true });
    }

    await page.waitForTimeout(500);
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });

  test('分類、商戶、搜尋、排序全部收窄結果', async ({ page }, testInfo) => {
    await openJetso(page, testInfo.project.name);

    await page.getByTestId('jetso-cat-飲食').click();
    await expect(page.getByTestId('jetso-count')).toContainText('2');
    await expect(page.getByTestId('jetso-list').locator('li')).toHaveCount(2);
    await expectNoHorizontalOverflow(page);

    await page.getByTestId('jetso-cat-all').click();
    await expect(page.getByTestId('jetso-count')).toContainText(String(LIVE_COUNT));

    await page.getByTestId('jetso-merchant-屈臣氏').click();
    await expect(page.getByTestId('jetso-count')).toContainText('2');
    await expect(page.getByTestId('jetso-list').locator('li')).toHaveCount(2);
    await page.getByTestId('jetso-merchant-all').click();

    await page.getByTestId('jetso-search').fill('7-Eleven');
    await expect(page.getByTestId('jetso-count')).toContainText('1');
    await page.getByTestId('jetso-search').fill('');
    await expect(page.getByTestId('jetso-count')).toContainText(String(LIVE_COUNT));

    await page.getByTestId('jetso-search').fill('壽司');
    await expect(page.getByText('搵唔到符合嘅優惠')).toBeVisible();
    await page.getByRole('button', { name: '清除篩選' }).first().click();
    await expect(page.getByTestId('jetso-count')).toContainText(String(LIVE_COUNT));

    await page.getByTestId('jetso-sort').selectOption('ending');
    const firstCard = page.getByTestId('jetso-list').locator('li').first();
    await expect(firstCard).toContainText('屈臣氏');
  });

  test('優惠目錄載入失敗會顯示錯誤同「再試」', async ({ page }, testInfo) => {
    const errors = watchErrors(page);
    await page.unroute('**/data/derived/jetso.json');
    await page.route('**/data/derived/jetso.json', (route) => route.abort('connectionrefused'));

    await openJetso(page, testInfo.project.name);

    await expect(page.getByTestId('jetso-error')).toBeVisible();
    await expect(page.getByTestId('jetso-source')).toContainText('未載入');
    await expect(page.getByTestId('jetso-total')).toHaveText('0');
    await expect(page.getByRole('button', { name: '再試' })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.waitForTimeout(500);
    // abort 咗嘅請求本身會出「Failed to load resource」，呢個係預期之內
    const unexpected = errors.filter((text) => !/net::ERR|Failed to load resource/i.test(text));
    expect(unexpected, `console errors: ${unexpected.join(' | ')}`).toEqual([]);
  });
});
