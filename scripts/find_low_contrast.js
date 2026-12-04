/* Find low-contrast text elements: report tag, text, colors, classes. */
const { chromium } = require('playwright');

function lum(c) {
  const [r, g, b] = c.match(/\d+/g).slice(0, 3).map(Number).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

(async () => {
  const browser = await chromium.launch();
  for (const route of ['/#/contact', '/#/services', '/#/ai-lab']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1800);
    const hits = await page.evaluate(() => {
      function lum(c) {
        const [r, g, b] = c.match(/\d+/g).slice(0, 3).map(Number).map((v) => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      function ratio(a, b) {
        const la = lum(a), lb = lum(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
      }
      const out = [];
      const els = document.querySelectorAll('p, span, h1, h2, h3, h4, a, button, div');
      for (const el of els) {
        if (el.children.length > 0) continue;
        const text = (el.textContent || '').trim();
        if (text.length < 3) continue;
        const cs = getComputedStyle(el);
        const color = cs.color;
        let bg = cs.backgroundColor;
        // walk up for non-transparent bg
        let node = el;
        while (node && (bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent')) {
          node = node.parentElement;
          if (node) bg = getComputedStyle(node).backgroundColor;
        }
        if (bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') continue;
        const r = ratio(color, bg);
        const size = parseFloat(cs.fontSize);
        const weight = parseInt(cs.fontWeight);
        const need = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
        if (r < need) {
          out.push({
            text: text.slice(0, 40),
            color, bg,
            ratio: Math.round(r * 10) / 10,
            need,
            size,
            cls: (typeof el.className === 'string' ? el.className : '').slice(0, 90),
          });
        }
      }
      return out.slice(0, 8);
    });
    console.log('====', route, JSON.stringify(hits, null, 1));
    await page.close();
  }
  await browser.close();
})();
