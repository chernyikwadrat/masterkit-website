import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {PNG} from 'pngjs';
import pixelmatch from 'pixelmatch';

const beforeUrl=process.env.MK_BEFORE_URL||'http://127.0.0.1:4191';
const afterUrl=process.env.MK_AFTER_URL||'http://127.0.0.1:4192';
const runs=path.resolve('visual-qa/runs');
await fs.mkdir(runs,{recursive:true});
const output=await fs.mkdtemp(path.join(runs,`site-migration-${Date.now()}-`));
const browser=await chromium.launch();
const report=[];
const widths=(process.env.MK_QA_WIDTHS||'1440,390').split(',').map(Number);
const cases=[
 ['home','masterkit-home.html'],['about','masterkit-about.html'],['dealers','masterkit-dealers.html'],
 ['warranty','masterkit-warranty.html'],['news','masterkit-news.html'],
 ['article','masterkit-news-article.html?id=rear-light'],['promo','masterkit-promo-article.html'],
 ['groups','catalog-groups.third.html'],['search','catalog-search.html'],['parts','masterkit-parts-catalog.html'],
 ['part-query','catalog-search.html'],['part-popup','catalog-search.html'],
 ['vehicle-options','catalog-groups.third.html?mode=machine'],
 ['expanded-result','masterkit-parts-catalog.html'],
];
async function capture(version,baseUrl,viewport,name,url){
 const page=await browser.newPage({viewport,reducedMotion:'reduce'});
 const errors=[];const missing=[];const proxyRequests=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(baseUrl))missing.push(response.url())});
 page.on('request',request=>{if(request.url().includes(':8766'))proxyRequests.push(request.url())});
 await page.route('https://**/*',route=>route.abort());
 await page.route('http://127.0.0.1:8766/**',route=>route.abort());
 await page.goto(`${baseUrl}/${url}`,{waitUntil:'networkidle'});
 if(['part-query','part-popup'].includes(name)){
  await page.locator('#catalog-search-input').fill('77AP');
  const suggestion=page.locator('button[data-suggestion-value="77AP198"]');
  await suggestion.waitFor();
  if(name==='part-popup'){
   await suggestion.click();
   await page.locator('dialog[open]').waitFor();
  }
 }
 if(name==='vehicle-options'){
  await page.locator('#catalog-search-input').focus();
  await page.locator('[data-machine-brand="AUDI"]').click();
  await page.locator('[data-machine-model="80"]').click();
  await page.locator('[data-machine-configuration]').first().waitFor({state:'attached'});
 }
 if(name==='expanded-result'){
  const row=page.locator('.item .row-button').first();
  await row.click();
  await page.waitForFunction(()=>document.querySelector('.item .row-button')?.getAttribute('aria-expanded')==='true');
 }
 if(['groups','search'].includes(name))await page.locator('#catalog-search-input').focus();
 if(name==='home'){
  // Focus stops the typing demo so both builds are captured in the same state.
  await page.locator('#home-catalog-search-input').evaluate(input => input.focus({preventScroll:true}));
 }
 if(name==='parts')await page.waitForSelector('.item');
 if(name==='dealers')await page.locator('#dealer-list [data-dealer-city-open]').first().waitFor();
 await page.evaluate(async()=>{
  await document.fonts.ready;
  document.querySelectorAll('img[loading="lazy"]').forEach(img=>img.loading='eager');
  await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));
 });
 await page.waitForTimeout(700);
 const state=await page.evaluate(()=>({
  title:document.title,
  text:document.body.innerText,
  overflow:document.documentElement.scrollWidth>innerWidth,
 }));
 const file=path.join(output,`${viewport.width}-${name}-${version}.png`);
 await page.screenshot({path:file,fullPage:true,animations:'disabled'});
 await page.close();return{errors,missing,proxyRequests,state,file};
}
try{
 for(const width of widths){
  const viewport={width,height:width<=650?844:900};
  for(const[name,url]of cases.filter(([name])=>!process.argv[2]||process.argv[2].split(',').includes(name))){
   const before=await capture('before',beforeUrl,viewport,name,url);
   const after=await capture('after',afterUrl,viewport,name,url);
   const a=PNG.sync.read(await fs.readFile(before.file)),b=PNG.sync.read(await fs.readFile(after.file));
   const sameSize=a.width===b.width&&a.height===b.height;
   let pixels=null;
   if(sameSize){
    const diff=new PNG({width:a.width,height:a.height});
    pixels=pixelmatch(a.data,b.data,diff.data,a.width,a.height,{threshold:0,includeAA:true});
    if(pixels)await fs.writeFile(path.join(output,`${viewport.width}-${name}-diff.png`),PNG.sync.write(diff));
   }
   const result={width:viewport.width,name,sameSize,changedPixels:pixels,
    sameText:after.state.text===before.state.text,overflow:after.state.overflow,
    baselineErrors:before.errors,errors:after.errors,missing:after.missing,proxyRequests:after.proxyRequests};
   report.push(result);console.log(JSON.stringify(result));
  }
 }
}finally{
 await browser.close();await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2));
 console.log(`Report: ${output}`);
}
assert.ok(report.every(result=>result.sameSize&&result.changedPixels===0&&result.sameText&&!result.overflow&&result.errors.length===0&&result.missing.length===0&&result.proxyRequests.length===0),'Inspect migration report');
