/* Real visual previews of working pages, not AI approximations.
   Completely isolated browser context with empty storage; no student data exported.
*/
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const DEST = path.join(process.cwd(),'mistr-sveta','martin','previews-real');
fs.mkdirSync(DEST,{recursive:true});
const programs = ['6323-k','6445-h','6444-h'];
const base = 'http://127.0.0.1:8765/mistr-sveta/martin/aplikace.html';
const wait = t => new Promise(resolve=>setTimeout(resolve,t));

async function open(page,id,hash){
  const u = base+'?v=preview-capture&odbor='+id+'&lang=sk#'+hash;
  await page.goto('about:blank',{waitUntil:'domcontentloaded'});
  await page.goto(u,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForSelector('#workspace',{timeout:15000});
  await page.waitForTimeout(600);
  // Retire previous decorative link pictures from the captured target UI.
  await page.evaluate(() => document.querySelectorAll('.ms-mini-preview').forEach(el=>el.remove()));
}
async function capture(page,id,key,selector,{maxHeight=360,maxWidth=930}={}){
  const loc=page.locator(selector).first();
  await loc.waitFor({state:'visible',timeout:12000});
  await loc.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await page.waitForTimeout(280);
  const b=await loc.boundingBox();
  if(!b||b.width<30||b.height<25)throw new Error('Empty image section: '+id+' / '+key+' / '+selector);
  const viewport=page.viewportSize();
  let x=Math.max(0,Math.floor(b.x));
  let y=Math.max(0,Math.floor(b.y));
  // The target may be wider than the viewport, but never capture outside it.
  const width=Math.min(Math.floor(b.width),maxWidth,viewport.width-x-2);
  const height=Math.min(Math.floor(b.height)+(key==='profile'?250:0),maxHeight,viewport.height-y-2);
  if(width<60||height<30)throw new Error('Invalid capture bounds '+JSON.stringify({id,key,b,width,height}));
  const dest=path.join(DEST,key+'-'+id+'.jpg');
  await page.screenshot({path:dest,type:'jpeg',quality:86,animations:'disabled',clip:{x,y,width,height},timeout:15000});
  const size=fs.statSync(dest).size;
  if(size<2500)throw new Error('Screenshot unexpectedly small: '+dest+' '+size);
  console.log('CAPTURED',path.basename(dest),width+'x'+height,size);
}
async function run(){
 const browser=await chromium.launch({headless:true});
 const failures=[];
 try{
  for(const id of programs){
   const context=await browser.newContext({viewport:{width:1180,height:840},deviceScaleFactor:1,locale:'sk-SK'});
   const page=await context.newPage();
   page.on('pageerror',e=>console.log('PAGE WARNING',id,e.message.slice(0,190)));
   try {
    async function task(key,hash,selector,prepare,maxHeight){
      try{
       await open(page,id,hash);
       if(prepare)await prepare();
       await capture(page,id,key,selector,{maxHeight:maxHeight||340});
      }catch(e){failures.push(id+' '+key+' '+String(e.message).slice(0,250));console.log('FAILED',id,key,String(e));}
    }
    await task('dictionary','slovnik','.ms-dictionary-hero',null,355);
    await task('planner','planovac','.shift-spot',null,350);
    await task('career','karierna-mapa','.career-atlas',null,375);
    await task('profile','profil-odboru','.page-title',null,290);
    await task('skills','moja-cesta','.chapter-grid',async()=>{
       await page.locator('.ms-skill-library > summary').click();
    },325);
    await task('calendar','planovac','.season-plan',async()=>{
       await page.locator('.season-plan > summary').click();
       await page.locator('.cal-month > summary').first().click();
    },360);
    await task('progress','planovac','.skill-shelf',async()=>{
       await page.locator('.skill-shelf > details:first-child > summary').click();
    },320);
    await task('favourites','planovac','.skill-shelf',async()=>{
       await page.locator('.skill-shelf > details:nth-child(2) > summary').click();
    },320);
    await task('modules','moja-cesta','.menu-program',async()=>{
       await page.locator('.ms-skill-library > summary').click();
       await page.locator('.menu-program > summary').click();
    },320);
    await task('add','planovac','#picker',async()=>{
       await page.locator('.shift-spot [data-ms-action="plan-edit"]').first().click();
       await page.locator('#picker').waitFor({state:'visible'});
    },360);
   }finally{await context.close();}
  }
 }finally{await browser.close();}
 const wanted=programs.length*10;
 const files=fs.readdirSync(DEST).filter(n=>n.endsWith('.jpg'));
 console.log('TOTAL',files.length,'EXPECTED',wanted);
 if(failures.length||files.length!==wanted){console.error('SCREENSHOT FAILURES\n'+failures.join('\n'));process.exitCode=1;}
}
run().catch(e=>{console.error(e);process.exit(1);});
