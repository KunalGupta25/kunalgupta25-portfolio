/* Screenshot pages incl. dark mode for visual check. */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const shots = [
    ['/', '/tmp/render/home2.png', null],
    ['/#/projects', '/tmp/render/projects2.png', null],
    ['/', '/tmp/render/home-dark2.png', 'dark'],
  ];
  for (const [route, out, scheme] of shots) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
      colorScheme: scheme || 'light',
    });
    await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: out, fullPage: false });
    await page.close();
  }
  await browser.close();
  console.log('done');
})();
