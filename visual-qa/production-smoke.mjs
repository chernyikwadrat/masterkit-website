import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';

let server;
const baseUrl=process.env.MK_QA_BASE_URL||await new Promise((resolve,reject)=>{
 server=spawn(process.execPath,['tools/server/serve.mjs'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']});
 const timeout=setTimeout(()=>reject(new Error('Preview server timed out')),10000);
 server.once('error',error=>{clearTimeout(timeout);reject(error)});
 server.once('exit',code=>{if(code){clearTimeout(timeout);reject(new Error(`Preview exited: ${code}`))}});
 server.stdout.on('data',data=>{const url=String(data).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];if(url){clearTimeout(timeout);resolve(url)}});
 server.stderr.on('data',data=>process.stderr.write(data));
});
const browser=await chromium.launch().catch(error=>{server?.kill('SIGTERM');throw error});
const errors=[];const missing=[];const proxy=[];
const context=await browser.newContext({reducedMotion:'reduce'});
context.on('page',page=>{
 page.on('pageerror',error=>errors.push(`${page.url()}: ${error.message}`));
 page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(baseUrl))missing.push(response.url())});
 page.on('request',request=>{if(request.url().includes(':8766'))proxy.push(request.url())});
});
// Exercise the deterministic offline map state, not the availability of Yandex.
await context.route('https://**/*',route=>route.abort());
const page=await context.newPage();
try{
 for(const width of (process.env.MK_SMOKE_FLOW_ONLY?[]:[1440,768,390])){
  await page.setViewportSize({width,height:900});
  for(const name of ['masterkit-home.html','masterkit-about.html','masterkit-dealers.html','masterkit-warranty.html','masterkit-news.html','masterkit-news-article.html?id=rear-light','masterkit-promo-article.html','catalog-groups.third.html','catalog-search.html','masterkit-parts-catalog.html']){
   await page.goto(`${baseUrl}/${name}`,{waitUntil:'networkidle'});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${width}/${name}: overflow`);
  }
  console.log(`Pages passed at ${width}px`);
 }
 await page.setViewportSize({width:1440,height:900});
 await page.goto(`${baseUrl}/catalog-search.html`,{waitUntil:'networkidle'});
 await page.locator('#catalog-search-input').fill('77AP');
 await page.locator('button[data-suggestion-value="77AP198"]').waitFor();
 await page.locator('button[data-suggestion-value="77AP198"]').click({force:true});
 await page.locator('dialog[open]').waitFor();
 assert.ok((await page.locator('dialog[open]').innerText()).includes('77AP198'));
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
 console.log('Product popup opened and closed');

 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});
  await page.goto(`${baseUrl}/catalog-search.html?mode=machine`,{waitUntil:'networkidle'});
  await page.locator('#catalog-search-input').focus();
  await page.locator('[data-machine-brand="AUDI"]').click();
  await page.locator('[data-machine-model="80"]').click();
  const configuration=page.locator('[data-machine-configuration]').first();
  await configuration.waitFor({state:'attached'});
  if(!await configuration.isVisible())await page.locator('[data-machine-config-toggle]').first().click();
  if(width===1440){await configuration.focus();await configuration.press('Enter');}
  else await configuration.click();
  await page.waitForURL(url => url.pathname.endsWith('masterkit-parts-catalog.html'));
  await page.locator('.item').first().waitFor();
  assert.ok(await page.locator('.item').count()>0);
  console.log(`Vehicle selection reached results at ${width}px`);
 }
 // The spotlight arrows belong to the desktop layout.
 await page.setViewportSize({width:1440,height:900});
 await page.goto(`${baseUrl}/masterkit-news.html`,{waitUntil:'networkidle'});
 await page.locator('[data-news-load-more-toggle]').click();
 await page.waitForFunction(()=>document.querySelector('[data-news-load-more]').hidden);
 assert.match(await page.locator('[data-news-position]').textContent(),/^1\/\d+$/);
 assert.equal(await page.locator('[data-news-indicator]').getAttribute('role'),'progressbar');
 await page.locator('.mk-site-footer__email input').fill('reader@example.test');
 await page.locator('.mk-site-footer__email button').click();
 assert.match(await page.locator('.mk-site-footer__email [role="status"]:visible').innerText(),/пока недоступна/);
 await page.goto(`${baseUrl}/masterkit-about.html`,{waitUntil:'networkidle'});
 await page.locator('.contact-form [name="name"]').fill('Демо');
 await page.locator('.contact-form [name="email"]').fill('reader@example.test');
 await page.locator('.contact-form [name="message"]').fill('Проверка демонстрационной формы');
 await page.locator('.contact-form button[type="submit"]').click();
 await page.waitForSelector('.contact-form [role="status"]');
 assert.match(await page.locator('.contact-form [role="status"]').innerText(),/Демонстрационная форма/);
 console.log('News controls and demo forms passed');
 await page.goto(`${baseUrl}/masterkit-home.html?dev=1`,{waitUntil:'networkidle'});
 assert.equal(await page.locator('.mk-dev-toggle,.mk-grid-dev-panel').count(),0);
 // Repeated breakpoint transitions used to cause a DOM hierarchy exception.
 for(const width of [768,1440,390,1440])await page.setViewportSize({width,height:900});
 await page.waitForTimeout(300);
 assert.deepEqual(errors,[],'Runtime errors');assert.deepEqual(missing,[],'Missing local resources');assert.deepEqual(proxy,[],'Local proxy requests');
 console.log('Production browser checks passed');
}finally{
 await browser.close();server?.kill('SIGTERM');
}
