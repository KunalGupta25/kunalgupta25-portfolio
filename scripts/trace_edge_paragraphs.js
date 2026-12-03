/* Trace ancestor chain of <p> elements hugging the viewport edge. */
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto('http://localhost:3000/#/projects', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const info = await page.evaluate(() => {
    const out = [];
    for (const p of document.querySelectorAll('p')) {
      const r = p.getBoundingClientRect();
      const text = (p.textContent || '').trim();
      if (text.length < 40 || r.left >= 16) continue;
      const chain = [];
      let el = p;
      for (let i = 0; i < 6 && el; i++) {
        const cls = typeof el.className === 'string' && el.className
          ? '.' + el.className.split(' ').slice(0, 2).join('.')
          : '';
        chain.push(el.tagName + (el.id ? '#' + el.id : '') + cls);
        el = el.parentElement;
      }
      out.push({ text: text.slice(0, 50), left: Math.round(r.left), display: getComputedStyle(p).display, chain });
    }
    return out.slice(0, 6);
  });
  console.log(JSON.stringify(info, null, 1));
  await browser.close();
})();
