import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

// Serve the project first. Supply a pre-refactor script saved outside the repo.
// No old implementation is retained in production or in the test sources.
const baselinePath = process.argv[2];
if (!baselinePath) throw new Error('Usage: node visual-qa/check-news-refactor.mjs /absolute/path/to/original-masterkit-news.js');
const original = await fs.readFile(baselinePath, 'utf8');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'visual-qa/runs', `news-refactor-${Date.now()}`);
await fs.mkdir(output, { recursive: true });
const baseUrl = process.env.MK_QA_BASE_URL || 'http://127.0.0.1:4187';
const browser = await chromium.launch({ headless: true });
const report = [];

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => img.decode().catch(() => {})));
  });
  await page.waitForTimeout(500);
}

async function capture(version, viewport, scenario) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  if (version === 'before') {
    await page.route('**/masterkit-news.js*', route => route.fulfill({ contentType: 'text/javascript', body: original }));
  }
  const article = scenario === 'article' || scenario === 'missing' || scenario === 'no-id';
  const url = article
    ? `masterkit-news-article.html${scenario === 'no-id' ? '' : `?id=${scenario === 'article' ? 'rear-light' : 'missing'}`}`
    : 'masterkit-news.html';
  await page.goto(`${baseUrl}/${url}`, { waitUntil: 'networkidle' });
  if (!article) await page.waitForSelector('.news-lead-card');
  await settle(page);
  if (scenario === 'expanded') {
    await page.locator('[data-news-load-more-toggle]').click();
    await page.waitForFunction(() => document.querySelector('[data-news-load-more]').hidden);
  }
  if (scenario === 'slide-next') {
    await page.locator('[data-news-position]').waitFor();
    assert.match(await page.locator('[data-news-position]').textContent(), /^1\/\d+$/);
  }
  if (scenario === 'filter-product') {
    // The existing filter controls are hidden in the source markup. Exercise
    // their registered handler without making new controls visible to users.
    await page.locator('[data-news-filter="product"]').evaluate(button => button.click());
  }
  if (scenario === 'newsletter') {
    await page.locator('.mk-site-footer__email input').fill('reader@example.com');
    await page.locator('.mk-site-footer__email button').click();
    await page.waitForSelector('.mk-site-footer__email [role="status"]');
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
  const state = await page.evaluate(() => ({
    title: document.title,
    leads: document.querySelector('[data-news-leads]')?.innerHTML ?? null,
    index: document.querySelector('[data-news-index]')?.innerHTML ?? null,
    slide: document.querySelector('[data-news-slide]')?.innerHTML ?? null,
    position: document.querySelector('[data-news-position]')?.textContent ?? null,
    status: document.querySelector('[data-news-status]')?.textContent ?? null,
    article: document.querySelector('.article-content')?.innerHTML ?? null,
    newsletter: document.querySelector('.mk-site-footer__email [role="status"]')?.textContent ?? null,
    expanded: document.querySelector('[data-news-load-more-toggle]')?.getAttribute('aria-expanded') ?? null,
    overflow: document.documentElement.scrollWidth > window.innerWidth,
  }));
  const file = path.join(output, `${viewport.width}-${scenario}-${version}.png`);
  await page.screenshot({ path: file, fullPage: true, animations: 'disabled' });
  await page.close();
  return { state, file, errors };
}

try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    for (const scenario of ['default', 'expanded', 'slide-next', 'filter-product', 'article', 'missing', 'no-id', 'newsletter']) {
      const before = await capture('before', viewport, scenario);
      const after = await capture('after', viewport, scenario);
      assert.deepEqual(after.state, before.state, `${viewport.width}/${scenario}: DOM/state changed`);
      assert.deepEqual(after.errors, before.errors, `${viewport.width}/${scenario}: new browser errors`);
      const a = PNG.sync.read(await fs.readFile(before.file));
      const b = PNG.sync.read(await fs.readFile(after.file));
      assert.equal(b.width, a.width);
      assert.equal(b.height, a.height);
      const diff = new PNG({ width: a.width, height: a.height });
      const pixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0, includeAA: true });
      if (pixels) await fs.writeFile(path.join(output, `${viewport.width}-${scenario}-diff.png`), PNG.sync.write(diff));
      report.push({ width: viewport.width, scenario, changedPixels: pixels, baselineErrors: before.errors, overflow: after.state.overflow });
      console.log(JSON.stringify(report.at(-1)));
    }
  }
} finally {
  await browser.close();
  await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`Report: ${output}`);
}
assert.ok(report.every(item => item.changedPixels === 0), 'Visual differences found; inspect diff screenshots');
