/* Screenshot key pages for visual check. */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const shots = [
    ['/', '/tmp/render/home.png'],
    ['/#/projects', '/tmp/render/projects.png'],
    ['/#/services', '/tmp/render/services.png'],
    ['/#/ai-lab', '/tmp/render/ai-lab.png'],
  ];
  for (const [route, out] of shots) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: out, fullPage: false });
    await page.close();
  }
  await browser.close();
  console.log('done');
})();
