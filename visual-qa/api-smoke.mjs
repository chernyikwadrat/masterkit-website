import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { apiConfig } from '../dist/src/config/api.js';

const basePath = '/qa-api';
assert.deepEqual(apiConfig, { baseUrl: basePath, features: ['catalog', 'dealers', 'news', 'forms'] },
  'Build with MASTERKIT_API_BASE_URL=/qa-api and MASTERKIT_API_FEATURES=catalog,dealers,news,forms');

const vehicle = {
  vehicleId: 'vehicle/opaque:+1', make: 'AUDI', model: 'Twin QA', modification: '2.0',
  dates: '2021–', engineCode: 'QA20', powerHp: '150', fuel: 'Бензин',
};
const alternate = { ...vehicle, vehicleId: 'vehicle/opaque:+2' };
const part = {
  sku: '90AX01', description: 'Деталь из API 1', specs: ['Диаметр: 90 мм'],
  properties: [['EAN-13', '1000']], fits: ['AUDI Twin QA 2.0'], image: '/assets/figma/pages/news-card-1.png',
};
const other = { ...part, sku: '90AX02', description: 'Деталь из API 2' };
const snapshot = {
  catalog: {
    source: 'browser contract fixture', vehicle, brands: ['AUDI'],
    groups: [{ id: 'api-parts', name: 'Категория API', sectionId: 'brakes', products: [part, other] }],
  },
  applicability: {
    [part.sku]: [{ ...vehicle, displacement: '1997', bodyStyle: 'Седан' }],
    [other.sku]: [{ ...alternate, displacement: '1997', bodyStyle: 'Седан' }],
  },
};
const story = {
  id: 'report/1 + QA', title: 'Новость API <strong>буквально</strong>',
  summary: 'Краткое описание API', detail: 'Полный текст новости API.',
  category: 'company', date: '2026-01-12', image: '/assets/figma/pages/news-card-1.png',
};
const dealer = {
  id: 'dealer-qa', name: 'Сеть API', city: 'Город API', region: '', address: 'Улица API, 1',
  website: 'dealers.example.test', type: 'Оптовые', coordinates: [55, 37], source: 'browser contract fixture',
};
const partners = {
  contacts: { email: 'api@example.test', phone: '+71111111111', phoneLabel: '+7 111 111 11 11' },
  networks: [{ name: dealer.name, type: dealer.type, website: dealer.website }],
  marketplaces: ['Витрина API'],
};

const requests = [];
const submissions = [];
function json(response, value, status = 200) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(value));
}

async function serveApi(req, response, url) {
  requests.push(url.pathname);
  const routes = {
    '/catalog': () => json(response, snapshot),
    '/dealers': () => json(response, [dealer]),
    '/partners': () => json(response, partners),
    '/news': () => json(response, [story]),
    '/article': () => url.searchParams.get('id') === story.id ? json(response, story) : json(response, {}, 404),
    '/suggestions': async () => {
      const mode = url.searchParams.get('mode');
      const query = url.searchParams.get('query');
      if (query === '90SLOW') await new Promise(resolveDelay => setTimeout(resolveDelay, 800));
      if (query === '90ERR') return json(response, { kind: 'fixture failure' }, 503);
      const results = query === '90AX' || query === 'QA20' ? [
        mode === 'engine'
          ? { mode, type: 'motorCode', value: 'QA20' }
          : { mode, type: 'article', value: part.sku, sku: part.sku, group: part.description, image: part.image },
      ] : [];
      return json(response, results);
    },
    '/forms': async () => {
      assert.equal(req.method, 'POST');
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      submissions.push(JSON.parse(Buffer.concat(chunks).toString()));
      return json(response, { status: 'accepted' });
    },
  };
  const path = url.pathname.slice(basePath.length);
  if (!Object.hasOwn(routes, path)) return json(response, {}, 404);
  await routes[path]();
}

const root = resolve('dist');
const mime = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith(basePath + '/')) return await serveApi(req, res, url);
    const file = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(root + sep)) return json(res, {}, 404);
    const content = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
    res.end(content);
  } catch (error) {
    json(res, {}, error.code === 'ENOENT' ? 404 : 500);
  }
});

let browser;
try {
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolveListen);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const runtimeErrors = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  await page.route('https://**/*', route => route.abort());

  await page.goto(`${origin}/catalog-groups.third.html`, { waitUntil: 'networkidle' });
  const input = page.locator('#catalog-search-input');
  await input.fill('90ERR');
  await page.getByRole('status', { name: '', exact: true }).filter({ hasText: 'Не удалось загрузить подсказки' }).waitFor();
  await input.fill('90AX');
  const suggestion = page.locator('button[data-suggestion-value="90AX01"]');
  await suggestion.click();
  const dialog = page.locator('dialog[open]');
  await dialog.locator('#compat-sticky-sku').waitFor();
  assert.equal(await dialog.locator('#compat-sticky-sku').textContent(), part.sku);
  assert.equal(requests.filter(path => path.endsWith('/catalog')).length, 1, 'Result popup reused the same snapshot');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await input.fill('90ZZ');
  await page.getByText('Ничего не найдено', { exact: true }).waitFor();
  const slowRequest = page.waitForRequest(request => request.url().includes('query=90SLOW'));
  await input.fill('90SLOW');
  await slowRequest;
  await page.locator('[data-search-mode="machine"]').click();
  await page.locator('[data-machine-brand="AUDI"]').waitFor();

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${origin}/catalog-groups.third.html?mode=machine`, { waitUntil: 'networkidle' });
    await input.focus();
    await page.locator('[data-machine-brand="AUDI"]').click();
    await page.locator('[data-machine-model="Twin QA"]').click();
    const configuration = page.locator('[data-machine-configuration]').nth(1);
    await configuration.waitFor({ state: 'attached' });
    if (!await configuration.isVisible()) await page.locator('[data-machine-config-toggle]').first().click();
    await configuration.click();
    await page.waitForURL(url => url.searchParams.get('vehicleId') === alternate.vehicleId);
    await page.locator('.item').getByText(other.description, { exact: true }).waitFor();
    assert.equal(await page.locator('.item').count(), 1);
    assert.equal(await page.locator('.item').getByText(part.description, { exact: true }).count(), 0);
  }

  // The lead links are replaced by the carousel on mobile.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${origin}/masterkit-news.html`);
  const articleLink = page.locator('[data-news-leads] a').first();
  assert.match(await articleLink.getAttribute('href'), /report%2F1/);
  assert.match(await articleLink.innerText(), /<strong>буквально<\/strong>/);
  await articleLink.click();
  await page.waitForFunction(title => document.querySelector('[data-article-title]')?.textContent === title, story.title);
  await page.goto(`${origin}/masterkit-about.html`);
  await page.locator('#partner-cards').getByText(dealer.name, { exact: true }).first().waitFor();
  await page.goto(`${origin}/masterkit-dealers.html`);
  await page.getByText(dealer.city, { exact: true }).first().waitFor();

  const newsletter = page.locator('.mk-site-footer__email');
  await newsletter.locator('input').fill('reader@example.test');
  await newsletter.locator('button').click();
  await newsletter.getByText('Подписка оформлена.', { exact: true }).waitFor();
  assert.deepEqual(submissions, [{ kind: 'newsletter', fields: { email: 'reader@example.test' } }]);
  assert.deepEqual(runtimeErrors, []);
  console.log('HTTP gateway checks passed: catalog, exact fit, suggestions, article, partners, dealers and form.');
} finally {
  await browser?.close();
  server.close();
}
