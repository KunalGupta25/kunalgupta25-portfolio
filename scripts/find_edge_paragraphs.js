/* Find <p> elements closer than 16px to the viewport edge. */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  for (const route of ['/#/projects', '/#/services', '/#/blog']) {
    await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    const hits = await page.evaluate(() => {
      const out = [];
      for (const p of document.querySelectorAll('p')) {
        const r = p.getBoundingClientRect();
        const text = (p.textContent || '').trim();
        if (text.length < 40) continue;
        if (r.left < 16 || r.right > innerWidth - 16) {
          out.push({
            text: text.slice(0, 70),
            left: Math.round(r.left),
            right: Math.round(innerWidth - r.right),
            cls: (p.className || '').slice(0, 80),
            parentCls: (p.parentElement?.className || '').slice(0, 80),
          });
        }
      }
      return out;
    });
    console.log(route, JSON.stringify(hits, null, 1));
  }
  await browser.close();
})();
