/* Inspect main's children after hash navigation. */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto('http://localhost:3000/#/projects', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  const info = await page.evaluate(() => {
    const main = document.querySelector('main');
    return Array.from(main.children).map((child) => ({
      tag: child.tagName,
      cls: (typeof child.className === 'string' ? child.className : '').slice(0, 60),
      opacity: getComputedStyle(child).opacity,
      display: getComputedStyle(child).display,
      childCount: child.children.length,
      firstText: (child.textContent || '').trim().slice(0, 40),
    }));
  });
  console.log(JSON.stringify(info, null, 1));
  await browser.close();
})();
