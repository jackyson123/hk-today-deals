import { test, type Page } from '@playwright/test';

async function gotoHome(page: Page) {
  await page.goto('/');
  await page.getByTestId('result-count').waitFor({ state: 'visible', timeout: 25_000 });
  await page.waitForTimeout(900);
}

/**
 * 交付用截圖：
 *   downloads/hk-today-deals-upgraded-desktop.png (1440×900)
 *   downloads/hk-today-deals-upgraded-mobile.png  (390×844)
 * 另外存全頁版本去 /workspace/tmp/ 方便檢查。
 */
test('capture delivery screenshots', async ({ page }, testInfo) => {
  await gotoHome(page);

  if (testInfo.project.name === 'desktop-1440') {
    await page.screenshot({ path: '../../downloads/hk-today-deals-upgraded-desktop.png' });
    await page.screenshot({ path: '../../tmp/hk-today-deals-desktop-full.png', fullPage: true });
  }

  if (testInfo.project.name === 'mobile-390') {
    await page.screenshot({ path: '../../downloads/hk-today-deals-upgraded-mobile.png' });
    await page.screenshot({ path: '../../tmp/hk-today-deals-mobile-full.png', fullPage: true });
  }

  if (testInfo.project.name === 'tablet-980') {
    await page.screenshot({ path: '../../tmp/hk-today-deals-tablet.png' });
    await page.screenshot({ path: '../../tmp/hk-today-deals-tablet-full.png', fullPage: true });
  }
});
