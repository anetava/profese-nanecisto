/* Visual smoke checks on empty demo data. Never touches students' saved records. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const base='http://127.0.0.1:8765/mistr-sveta/martin/aplikace.html';
const programs=[['6323-k',8],['6445-h',11],['6444-h',5]];
async function run(){
 const browser=await chromium.launch({headless:true});
 const records=[]; const out=process.env.RUNNER_TEMP||'/tmp';
 try{
  for(const [id,expected] of programs){
   for(const mobile of [false,true]){
    const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1365,height:940},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,locale:'sk-SK'});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    try{
      await page.goto(base+'?odbor='+id+'&lang=sk#portfolio',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.ms-badge-map .map-group',{timeout:15000});
      assert.equal(errors.length,0,'Page errors '+id+': '+errors.join('; '));
      const first=page.locator('.ms-badge-map .map-group').first();
      await first.locator('summary').click();
      const cards=first.locator('.ms-skill-badge');
      await cards.first().waitFor();
      assert.equal(await cards.count(),expected,id+' unexpected competency cards');
      const photos=await first.locator('.ms-skill-photo-base').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('src')));
      assert.equal(photos.length,expected);
      assert.equal(new Set(photos).size,expected,id+' duplicate thumbnails in same area');
      const ok=await first.locator('.ms-skill-photo-base').evaluateAll(nodes=>nodes.every(el=>el.complete&&el.naturalWidth>0));
      if(!ok){await page.waitForTimeout(700);}
      const allLoaded=await first.locator('.ms-skill-photo-base').evaluateAll(nodes=>nodes.every(el=>el.complete&&el.naturalWidth>0));
      assert.ok(allLoaded,'Missing photo file: '+id);
      for(const shape of ['original','friendly']){
       await page.evaluate(shape=>{document.documentElement.dataset.mistrLook=shape;},shape);
       const radius=await cards.first().locator('.ms-skill-photo').evaluate(el=>getComputedStyle(el).borderTopLeftRadius);
       assert.equal(radius,shape==='original'?'0px':'8px',id+' '+shape+' radius '+radius);
      }
      if(!mobile){
       await cards.first().hover();
       await page.mouse.move(280,220);
       await cards.first().hover();
       const opacity=Number(await cards.first().locator('.ms-skill-photo-colour').evaluate(el=>getComputedStyle(el).opacity));
       assert.ok(opacity>.9,'No color reveal on hover '+id);
      }
      const horizontal=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
      assert.ok(horizontal.scroll<=horizontal.w+3,'Horizontal overflow '+JSON.stringify(horizontal));
      await cards.first().click();
      await page.waitForTimeout(120);
      assert.ok(page.url().includes('zrucnost-'),'Skill link does not navigate '+id);
      records.push({id,mobile,cards:expected,shapes:'original/friendly',photos:'unique and loaded',link:'working'});
      await page.goto(base+'?odbor='+id+'&lang=sk#moja-cesta');
      await page.waitForSelector('.ms-vivid-showcase');
      assert.ok(await page.locator('.ms-vivid-card').count()>=2,'Home cards missing');
    } finally {await context.close();}
   }
  }
 }finally{await browser.close();}
 console.log('VISUAL SMOKE OK',JSON.stringify(records,null,2));
}
run().catch(e=>{console.error(e);process.exit(1)});
