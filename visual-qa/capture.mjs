import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { build } from '../tools/build/build.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.MK_QA_PORT || 4173);
const baseUrl = `http://127.0.0.1:${port}`;
const runId = new Date().toISOString().replace(/[:.]/g, '-');
const outputDir = path.join(root, 'visual-qa', 'runs', runId);

const pages = {
  home: {
    file: 'masterkit-home.html',
    reference: '/Users/malevichnastya/Downloads/Главная.png',
  },
  about: {
    file: 'masterkit-about.html',
    reference: '/Users/malevichnastya/Downloads/О компании.png',
  },
  warranty: {
    file: 'masterkit-warranty.html',
    reference: '/Users/malevichnastya/Downloads/Гарантия.png',
  },
  dealers: {
    file: 'masterkit-dealers.html',
    reference: null,
  },
  catalog: {
    file: 'catalog-groups.third.html',
    reference: null,
  },
};

const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

function getArg(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? null : process.argv[index + 1] || null;
}

function selectedPages() {
  const requested = getArg('--page');
  if (!requested) return Object.entries(pages);
  if (!pages[requested]) {
    throw new Error(`Unknown page "${requested}". Use: ${Object.keys(pages).join(', ')}`);
  }
  return [[requested, pages[requested]]];
}

async function serverIsReady() {
  try {
    const response = await fetch(`${baseUrl}/masterkit-home.html`, {
      signal: AbortSignal.timeout(800),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function startServerIfNeeded() {
  if (await serverIsReady()) return null;

  await build();
  const server = spawn(process.execPath, ['tools/server/serve.mjs'], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const errorLines = [];
  server.stderr.on('data', (chunk) => errorLines.push(String(chunk)));

  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (await serverIsReady()) return server;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  server.kill();
  throw new Error(`Could not start local server on ${baseUrl}: ${errorLines.join('')}`);
}

function cropPng(source, width, height) {
  const target = new PNG({ width, height });
  for (let y = 0; y < height; y += 1) {
    const sourceStart = y * source.width * 4;
    const targetStart = y * width * 4;
    source.data.copy(target.data, targetStart, sourceStart, sourceStart + width * 4);
  }
  return target;
}

async function comparePng(referencePath, screenshotPath, diffPath) {
  if (!existsSync(referencePath)) {
    return { status: 'missing-reference', referencePath };
  }

  const reference = PNG.sync.read(await fs.readFile(referencePath));
  const screenshot = PNG.sync.read(await fs.readFile(screenshotPath));
  const width = Math.min(reference.width, screenshot.width);
  const height = Math.min(reference.height, screenshot.height);
  const referenceCrop = cropPng(reference, width, height);
  const screenshotCrop = cropPng(screenshot, width, height);
  const diff = new PNG({ width, height });
  const changedPixels = pixelmatch(
    referenceCrop.data,
    screenshotCrop.data,
    diff.data,
    width,
    height,
    { threshold: 0.1, includeAA: false },
  );

  await fs.writeFile(diffPath, PNG.sync.write(diff));
  return {
    status: reference.width === screenshot.width && reference.height === screenshot.height ? 'compared' : 'dimension-mismatch',
    reference: { width: reference.width, height: reference.height },
    screenshot: { width: screenshot.width, height: screenshot.height },
    comparedArea: { width, height },
    changedPixels,
    changedPercent: Number(((changedPixels / (width * height)) * 100).toFixed(2)),
    diffPath,
  };
}

async function waitForPageSettled(page) {
  await page.evaluate(async () => {
    document.documentElement.classList.add('visual-qa-freeze');
    if (document.fonts?.ready) await document.fonts.ready;
    await Promise.all(
      [...document.images].map((image) => {
        if (image.complete) {
          return typeof image.decode === 'function' ? image.decode().catch(() => undefined) : undefined;
        }
        return new Promise((resolve) => {
          image.addEventListener('load', resolve, { once: true });
          image.addEventListener('error', resolve, { once: true });
        });
      }),
    );
  });
  await page.addStyleTag({
    content: `
      .visual-qa-freeze *, .visual-qa-freeze *::before, .visual-qa-freeze *::after {
        animation: none !important;
        transition: none !important;
        caret-color: transparent !important;
      }
    `,
  });
  await page.waitForTimeout(250);
}

const interactiveStates = {
  home: [
    { name: 'header-about-open', selector: '.mk-nav a[href="masterkit-about.html"]', action: 'hover', desktopOnly: true, wait: 200 },
    { name: 'header-about-panel-hover', selector: '.mk-mega-menu', action: 'hover', desktopOnly: true, wait: 200 },
    { name: 'header-about-link-hover', selector: '.mk-menu-links a', action: 'hover', desktopOnly: true, wait: 100 },
    { name: 'header-products-open', selector: '.mk-nav a[href="catalog-groups.third.html"]', action: 'hover', desktopOnly: true, wait: 200 },
    { name: 'accordion-open', selector: '.home-accordion:nth-child(2) .home-accordion-trigger', action: 'click' },
    { name: 'club-status-open', selector: '.home-club-status:nth-child(1) .home-club-status-trigger', action: 'click' },
    { name: 'mobile-menu-open', selector: '.mk-menu-toggle', action: 'click' },
    { name: 'mobile-menu-closed', selector: '.mk-menu-toggle', action: 'click' },
  ],
  about: [
    { name: 'quality-details-open', selector: '.accordion details:nth-child(2) summary', action: 'click' },
  ],
  warranty: [
    { name: 'benefit-open', selector: '.warranty-benefit:not(.is-open) .warranty-benefit-trigger', action: 'click' },
    { name: 'faq-open', selector: '.warranty-faq-list details:not([open]) summary', action: 'click' },
  ],
  dealers: [
    { name: 'search-filtered', selector: '#dealer-search-input', action: 'fill', value: 'Москва' },
  ],
  catalog: [
    { name: 'search-filled', selector: 'body.catalog-page-shell .search-input', action: 'fill', value: '77AA002' },
  ],
};

async function captureInteractiveStates(page, slug, viewport) {
  const captures = [];
  for (const state of interactiveStates[slug] || []) {
    if (state.desktopOnly && viewport.width < 1024) continue;
    const locator = page.locator(state.selector).first();
    if (await locator.count() === 0 || !await locator.isVisible()) continue;
    if (state.action === 'fill') await locator.fill(state.value);
    else if (state.action === 'hover') await locator.hover();
    else await locator.click();
    await page.waitForTimeout(state.wait || 150);
    const screenshotPath = path.join(outputDir, `${slug}-${viewport.name}-${state.name}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: true });
    captures.push({ name: state.name, screenshotPath });
  }
  return captures;
}

async function main() {
  await fs.mkdir(outputDir, { recursive: true });
  const server = await startServerIfNeeded();
  const browser = await chromium.launch({ headless: true });
  const results = [];

  try {
    for (const [slug, config] of selectedPages()) {
      for (const viewport of viewports) {
        const page = await browser.newPage({
          viewport,
          deviceScaleFactor: 1,
          locale: 'ru-RU',
          timezoneId: 'Europe/Moscow',
        });
        const consoleErrors = [];
        const pageErrors = [];
        const failedRequests = [];
        page.on('console', (message) => {
          if (message.type() === 'error') consoleErrors.push(message.text());
        });
        page.on('pageerror', (error) => pageErrors.push(error.message));
        page.on('requestfailed', (request) => {
          failedRequests.push(`${request.method()} ${request.url()} — ${request.failure()?.errorText || 'failed'}`);
        });

        const url = `${baseUrl}/${config.file}?qa=${runId}`;
        await page.goto(url, { waitUntil: 'networkidle' });
        await waitForPageSettled(page);
        const metrics = await page.evaluate(() => {
          const clippedByAncestor = (element, box) => {
            let ancestor = element.parentElement;
            while (ancestor && ancestor !== document.body) {
              const style = getComputedStyle(ancestor);
              const clipsX = ['hidden', 'clip', 'auto', 'scroll'].includes(style.overflowX);
              if (clipsX) {
                const ancestorBox = ancestor.getBoundingClientRect();
                if (box.right > ancestorBox.right + 1 || box.left < ancestorBox.left - 1) return true;
              }
              ancestor = ancestor.parentElement;
            }
            return false;
          };
          const boxes = [...document.querySelectorAll('body *')]
            .map((element) => ({ element, box: element.getBoundingClientRect() }))
            .filter(({ element, box }) => box.width > 0 && box.height > 0 && !clippedByAncestor(element, box))
            .map(({ box }) => box);
          const maxRight = Math.max(0, ...boxes.map((box) => box.right));
          const minLeft = Math.min(0, ...boxes.map((box) => box.left));
          return {
            title: document.title,
            scrollWidth: document.documentElement.scrollWidth,
            scrollHeight: document.documentElement.scrollHeight,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
            visualBounds: { minLeft, maxRight },
            horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1
              || maxRight > window.innerWidth + 1
              || minLeft < -1,
          };
        });

        const screenshotPath = path.join(outputDir, `${slug}-${viewport.name}.png`);
        await page.screenshot({ path: screenshotPath, fullPage: true });
        const comparisonPath = path.join(outputDir, `${slug}-${viewport.name}-diff.png`);
        const comparison = viewport.name === 'desktop' && config.reference
          ? await comparePng(config.reference, screenshotPath, comparisonPath)
          : { status: 'not-run' };
        const interactiveCaptures = await captureInteractiveStates(page, slug, viewport);

        results.push({
          page: slug,
          url,
          viewport,
          screenshotPath,
          interactiveCaptures,
          metrics,
          comparison,
          consoleErrors,
          pageErrors,
          failedRequests,
        });
        await page.close();
      }
    }
  } finally {
    await browser.close();
    if (server) server.kill();
  }

  const reportPath = path.join(outputDir, 'report.json');
  await fs.writeFile(reportPath, JSON.stringify({ runId, baseUrl, results }, null, 2));

  console.log(`Visual QA run: ${runId}`);
  console.log(`Artifacts: ${outputDir}`);
  for (const result of results) {
    const comparison = result.comparison.status === 'not-run'
      ? 'no reference'
      : `${result.comparison.status}, changed ${result.comparison.changedPercent ?? 'n/a'}%`;
    console.log(`${result.page}/${result.viewport.name}: ${comparison}; ${result.metrics.scrollWidth}x${result.metrics.scrollHeight}; `
      + `overflow=${result.metrics.horizontalOverflow}; states=${result.interactiveCaptures.length}; `
      + `errors=${result.consoleErrors.length + result.pageErrors.length + result.failedRequests.length}`);
  }
  console.log(`Report: ${reportPath}`);
}

main().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
