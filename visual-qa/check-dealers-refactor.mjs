import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const baseline = process.argv[2];
if (!baseline) throw new Error('Provide directory with pre-refactor dealers/about HTML and scripts');
const baseUrl = process.env.MK_QA_BASE_URL || 'http://127.0.0.1:4187';
const output = path.resolve(`visual-qa/runs/dealers-refactor-${Date.now()}`);
await fs.mkdir(output, {recursive:true});
const browser = await chromium.launch();
const results = [];
async function capture(version, viewport, scenario) {
  const page = await browser.newPage({viewport, reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // Deterministic offline map fallback in both versions. Live third-party map
  // initialization is external and is not certified by this comparison.
  await page.route('https://**/*', route => route.abort());
  if (version === 'before') {
    for (const file of ['masterkit-dealers.html','masterkit-about.html','masterkit-dealers.js','masterkit-about.js','masterkit-dealer-partners.js']) {
      const body = await fs.readFile(path.join(baseline, file), 'utf8');
      await page.route(`**/${file}*`, route => route.fulfill({contentType:file.endsWith('.html')?'text/html':'text/javascript',body}));
    }
  }
  const about = scenario.startsWith('about');
  await page.goto(`${baseUrl}/${about?'masterkit-about.html':'masterkit-dealers.html'}`,{waitUntil:'networkidle'});
  await page.waitForSelector(about?'#partner-cards .partner-card':'#dealer-list .dealer-city-table', {state:'attached'});
  await page.evaluate(async () => {await document.fonts.ready; await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));});
  if (scenario === 'query' || scenario === 'empty') await page.locator('#dealer-search-input').fill(scenario==='query'?'Москва':'zzzz-no-match');
  if (scenario === 'retail') await page.locator('[data-dealer-type="Розничные"]').click();
  if (scenario === 'network') await page.locator('[data-dealer-view="dealers"]').click();
  if (scenario === 'expand') await page.locator('[data-dealer-city-open]').nth(1).click();
  if (scenario === 'more') await page.locator('#dealer-load-more').click();
  if (scenario === 'about-retail') await page.locator('[data-partner-type="retail"]').click();
  if (scenario === 'about-marketplaces') await page.locator('[data-partner-type="marketplaces"]').click();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.waitForTimeout(700);
  const state = await page.evaluate(about => ({
    list: document.querySelector(about?'#partner-cards':'#dealer-list').innerHTML,
    empty: document.querySelector('#dealer-empty')?.hidden ?? null,
    more: document.querySelector('#dealer-load-more')?.hidden ?? null,
    overflow:document.documentElement.scrollWidth>window.innerWidth,
  }),about);
  const file=path.join(output,`${viewport.width}-${scenario}-${version}.png`);
  await page.screenshot({path:file,fullPage:true,animations:'disabled'});
  await page.close();
  return {state,errors,file};
}
try {
 for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
  for (const scenario of ['default','query','empty','retail','network','expand','more','about-default','about-retail','about-marketplaces']) {
   const before=await capture('before',viewport,scenario);
   const after=await capture('after',viewport,scenario);
   assert.deepEqual(after.state,before.state,`${viewport.width}/${scenario}: DOM mismatch`);
   assert.deepEqual(after.errors,before.errors,`${viewport.width}/${scenario}: new runtime errors`);
   const a=PNG.sync.read(await fs.readFile(before.file));
   const b=PNG.sync.read(await fs.readFile(after.file));
   assert.equal(b.width,a.width); assert.equal(b.height,a.height);
   const diff=new PNG({width:a.width,height:a.height});
   const pixels=pixelmatch(a.data,b.data,diff.data,a.width,a.height,{threshold:0,includeAA:true});
   if(pixels) await fs.writeFile(path.join(output,`${viewport.width}-${scenario}-diff.png`),PNG.sync.write(diff));
   results.push({width:viewport.width,scenario,changedPixels:pixels,baselineErrors:before.errors,overflow:after.state.overflow});
   console.log(JSON.stringify(results.at(-1)));
  }
 }
} finally {
 await browser.close();
 await fs.writeFile(path.join(output,'report.json'),JSON.stringify(results,null,2));
 console.log(`Report: ${output}`);
}
assert.ok(results.every(result=>result.changedPixels===0),'Visual differences found');
