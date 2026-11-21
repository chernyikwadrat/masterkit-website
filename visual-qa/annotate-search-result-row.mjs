import { chromium } from 'playwright';

const outputDir = '/Users/malevichnastya/Claude/Projects/.design/masterkit/search-results-audit-screens';
const url = 'http://127.0.0.1:4173/masterkit-parts-catalog.html?refresh=row-audit';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

async function annotate(selectors, label) {
  await page.evaluate(({ selectors, label }) => {
    document.querySelectorAll('[data-audit-overlay]').forEach((node) => node.remove());
    const root = document.querySelector('.mk-catalog-result');
    if (!root) throw new Error('mk-catalog-result not found');
    const rootRect = root.getBoundingClientRect();
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    selectors.forEach(({ selector, text }) => {
      const element = root.querySelector(selector) || (selector === '.mk-catalog-result' ? root : null);
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const box = document.createElement('div');
      box.dataset.auditOverlay = 'true';
      box.style.cssText = `position:absolute;left:${rect.left + scrollX}px;top:${rect.top + scrollY}px;width:${rect.width}px;height:${rect.height}px;border:2px solid #0a9f22;box-sizing:border-box;z-index:9999;pointer-events:none;`;
      const tag = document.createElement('span');
      tag.textContent = text;
      tag.style.cssText = 'position:absolute;left:-2px;top:-25px;padding:4px 8px;border-radius:5px;background:#0a9f22;color:#fff;font:600 12px/1.1 Arial,sans-serif;white-space:nowrap;';
      box.appendChild(tag);
      document.body.appendChild(box);
    });
    const title = document.createElement('div');
    title.dataset.auditOverlay = 'true';
    title.textContent = label;
    title.style.cssText = `position:absolute;left:${rootRect.left + scrollX}px;top:${Math.max(8, rootRect.top + scrollY - 58)}px;padding:7px 10px;background:#0a9f22;color:#fff;font:700 14px/1.1 Arial,sans-serif;z-index:10000;`;
    document.body.appendChild(title);
  }, { selectors, label });
}

await page.goto(url, { waitUntil: 'networkidle' });
const result = page.locator('.mk-catalog-result').first();
await result.scrollIntoViewIfNeeded();
await annotate([
  { selector: '.mk-catalog-result', text: 'mk-catalog-result' },
  { selector: '.mk-catalog-result__trigger', text: 'mk-catalog-result__trigger' },
  { selector: '.mk-catalog-result__title', text: 'title' },
  { selector: '.mk-catalog-result__sku', text: 'sku' }
], 'COMPONENT COVERAGE · CLOSED ROW');
await page.screenshot({ path: `${outputDir}/search-result-row-components-closed.png`, fullPage: true });

await page.locator('.mk-catalog-result__trigger').click();
await page.waitForTimeout(450);
await result.scrollIntoViewIfNeeded();
await annotate([
  { selector: '.mk-catalog-result', text: 'mk-catalog-result' },
  { selector: '.mk-catalog-result__trigger', text: 'mk-catalog-result__trigger' },
  { selector: '.mk-catalog-result__details-shell', text: 'details-shell' },
  { selector: '.mk-catalog-result__details', text: 'details' },
  { selector: '.mk-catalog-result__specs', text: 'specs' }
], 'COMPONENT COVERAGE · OPEN ROW');
await page.screenshot({ path: `${outputDir}/search-result-row-components-open.png`, fullPage: true });

await browser.close();
