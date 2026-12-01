'use strict';
// Run from checkout: install Playwright separately, then
// node atelier-praxe-upv/tests/browser-acceptance.cjs /tmp/atelier-audit
// Only a local, fictional demo. No real student data or live service.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..','..');
const output=path.resolve(process.argv[2]||'/tmp/atelier-audit');
const app='/atelier-praxe-upv/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.pdf':'application/pdf'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    const file=path.resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    const bytes=await fs.readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
  }catch{res.writeHead(404).end();}
});
async function run(){
  await fs.mkdir(output,{recursive:true});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
  const failures=[],files=[];
  try{
    const context=await browser.newContext({viewport:{width:1440,height:960}});
    await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    context.on('page',p=>p.on('pageerror',err=>failures.push(err.message)));
    const page=await context.newPage();
    const go=async hash=>{await page.goto(origin+app+'?demo=1&profil=student/alex#'+hash);await page.locator('#content').waitFor();assert.equal(await page.locator('#mode').inputValue(),'student/alex')};
    const savePDF=async(p,name)=>{
      const dest=path.join(output,name+'.pdf');
      const bytes=await p.pdf({path:dest,format:'A4',printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false});
      assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
      assert.ok(bytes.length>1000,'Suspiciously short PDF: '+name);
      files.push({file:name+'.pdf',bytes:bytes.length});
    };
    await go('studium');
    const choices=await page.locator('#mode option').evaluateAll(nodes=>nodes.map(x=>({value:x.value,text:x.textContent})));
    for(const value of ['student/alex','ivp','school-technika','school-remesla','mentor/technika','mentor/remesla'])assert.ok(choices.some(x=>x.value===value),'Missing profile '+value);
    assert.ok(!choices.some(x=>/akademik/i.test(x.value+' '+x.text)));
    await page.screenshot({path:path.join(output,'studium-desktop.png'),fullPage:true});
    const blocks={ivp:'VVV173Z',group:'VVV174Z',guided:'VVV175Z',micro:'VVV176Z',continuous:'VVV177E',reflection:'VVV178Z'};
    for(const [id,code] of Object.entries(blocks)){
      await go('praxe/'+id);
      const form=page.locator('[data-sheet-form]');
      await form.waitFor();
      assert.match(await page.locator('.sheet-study-label').innerText(),new RegExp(code));
      const marker='FIKTIVNI-AUDIT-'+code;
      await form.locator('[name=sheetTitle]').fill(marker);
      await form.locator('[name=sheetDate]').fill('2026-11-30');
      await form.locator('details.sheet-downloads summary').click();
      for(const blank of [true,false]){
        const selector=blank?'[data-sheet-print-blank]':'[data-sheet-print]';
        const pending=page.waitForEvent('popup');
        await form.locator(selector).click();
        const popup=await pending;
        try{
          await popup.locator('body').waitFor();
          await popup.waitForFunction(()=>document.body.innerText.includes('FOXY'));
          const html=await popup.locator('body').innerText();
          assert.match(html,/FOXY/);
          assert.equal(html.includes(marker),!blank,'Blank/filled mismatch '+code);
          const tables=await popup.locator('.sheet-table table').evaluateAll(nodes=>nodes.map(table=>({
            header:table.tHead?.rows.length||0,
            cells:Array.from(table.rows[0]?.cells||[]).map(cell=>({tag:cell.tagName,scope:cell.scope})),
            bodyRows:Array.from(table.tBodies).reduce((n,body)=>n+body.rows.length,0)
          })));
          for(const table of tables){
            assert.equal(table.header,1,'Missing repeated print header '+code);
            assert.ok(table.cells.length&&table.cells.every(cell=>cell.tag==='TH'&&cell.scope==='col'),'Invalid print column headers '+code);
            assert.ok(table.bodyRows>0,'Missing printable table rows '+code);
          }
          await savePDF(popup,code+'-'+(blank?'blank':'filled'));
        }finally{await popup.close();}
      }
    }
    await go('materialy');
    assert.equal(await page.locator('[data-blank-practice]').count(),6);
    for(const hash of ['reflexe','skills','portfolio','podpora','skola']){
      await go(hash);
      assert.ok((await page.locator('#content').innerText()).trim().length>40,'Empty route '+hash);
    }
    await page.setViewportSize({width:390,height:844});
    await go('studium');
    await page.screenshot({path:path.join(output,'studium-mobile.png'),fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Mobile horizontal overflow');
    assert.deepEqual(failures,[],'Uncaught browser errors');
    await fs.writeFile(path.join(output,'result.json'),JSON.stringify({status:'PASS',files,profiles:choices.map(x=>x.value),limitations:'PDF visual review and complete role transition test remain separate.'},null,2));
    console.log('PASS: six routes, twelve browser PDFs, profile menu, mobile, basic routes. Review PDFs visually.');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
