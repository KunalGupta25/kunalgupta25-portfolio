/* Screenshot dark theme via next-themes localStorage key. */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1800);
  const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  console.log('dark class:', isDark);
  await page.screenshot({ path: '/tmp/render/home-dark3.png' });
  await browser.close();
})();
