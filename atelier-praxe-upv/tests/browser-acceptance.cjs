'use strict';
// Run from checkout: install Playwright separately, then
// node atelier-praxe-upv/tests/browser-acceptance.cjs /tmp/atelier-audit
// Only a local, fictional demo. No real student data or live service.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
// Keep the isolated transport regression tests in the same CI gate, before browser startup.
require('node:child_process').execFileSync(process.execPath,['--test',path.join(__dirname,'atelier-api-session.test.mjs')],{stdio:'inherit'});
require('node:child_process').execFileSync(process.execPath,['--test',path.join(__dirname,'kraau-evidence.test.cjs')],{stdio:'inherit'});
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
    const go=async hash=>{await page.goto(origin+app+'?demo=1&entry=preview&profil=student/alex#'+hash);await page.locator('#content').waitFor();assert.equal(await page.locator('#mode').inputValue(),'student/alex')};
    const savePDF=async(p,name)=>{
      const dest=path.join(output,name+'.pdf');
      const bytes=await p.pdf({path:dest,format:'A4',printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false});
      assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
      assert.ok(bytes.length>1000,'Suspiciously short PDF: '+name);
      // Chromium emits uncompressed page dictionary markers; this is a fixture-specific regression check.
      const pageCount=(bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
      assert.ok(pageCount>0,'Missing Chromium page dictionaries: '+name);
      files.push({file:name+'.pdf',bytes:bytes.length,pages:pageCount});
    };
    // Voluntary support reflections must never be handed to staff, including via direct route or file.
    const voluntary=['nacvik','adaptio','ss','kurzy'];
    const privateIds=[];
    for(const id of voluntary){
      await go('reflexe/nova/'+id);
      const widget=page.locator('[data-rf-widget="block"][data-block="'+id+'"]');
      const form=widget.locator('.rf-new [data-rf-compose]');
      await form.waitFor();
      assert.equal(await form.locator('button[value=submit]').count(),0,'Private tool offers submission '+id);
      const marker='FIKTIVNI-SOUKROMA-'+id;
      for(const field of ['observation','meaning','next']){
        const pick=form.locator('[data-pick-field]').filter({has:page.locator('input[data-pick-value][name="'+field+'"]')});
        const details=pick.locator('details.pick-own');
        if(await details.getAttribute('open')===null)await details.locator('summary').click();
        await pick.locator('[data-pick-own]').fill(marker+'-'+field);
      }
      // A fabricated submit button still cannot change the local sharing state.
      await form.evaluate(f=>{const b=document.createElement('button');b.type='submit';b.value='submit';b.formNoValidate=true;f.append(b);f.requestSubmit(b);b.remove();});
      assert.match(await form.locator('[data-rf-error]').innerText(),/Dobrovolné reflexe se nepředávají/);
      await form.locator('button[value=draft]').click();
      const saved=widget.locator('[data-rf-card]').filter({has:page.locator('input[name=observation][value="'+marker+'-observation"]')});
      await saved.waitFor();
      const recordId=await saved.getAttribute('data-rf-card');
      privateIds.push(recordId);
      await page.reload();
      await widget.locator('[data-rf-card="'+recordId+'"]').waitFor();
      assert.equal(await widget.locator('[data-rf-card="'+recordId+'"] .rf-draft').count(),1);
    }
    await page.goto(origin+app+'?demo=1&profil=ivp#reflexe');
    const queue=page.locator('[data-rf-widget="queue"]');
    await queue.waitFor();
    assert.equal(await page.locator('#mode').inputValue(),'ivp');
    for(const id of privateIds)assert.equal(await queue.locator('[data-rf-card="'+id+'"]').count(),0);
    for(const id of voluntary)assert.equal(await queue.locator('select[data-rf-filter=block] option[value="'+id+'"]').count(),0);
    // Existing legacy submitted voluntary records are also invisible in staff views.
    const legacyVisible=await page.evaluate(()=>{
      const sample={id:'rf-legacy-private',blockId:'adaptio',status:'submitted',history:[{type:'submitted',observation:'FIKTIVNI-LEGACY'}]};
      const ctx={role:'ivp',who:'fictional',people:[{id:'fictional',name:'Fiktivní'}],db:{fictional:{reflections:[sample]}}};
      return IVPREF.queue(ctx).includes('rf-legacy-private')||IVPREF.portfolio(ctx).length!==0||RFX.item(sample,'student','fictional')!=='';
    });
    assert.equal(legacyVisible,false);
    // A forged file with an optional block is rejected by the normal import UI.
    const packet={format:'atelier-praxi.reflexe',version:1,kind:'submission',studentId:'alex',id:'rf-fake-private',blockId:'adaptio',revision:1,submittedAt:'2026-11-30T12:00:00.000Z',topic:'Fiktivní',observation:'Fiktivní',meaning:'Fiktivní',next:'Fiktivní'};
    await queue.locator('[data-rfx-file]').setInputFiles({name:'fictional-private.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(packet))});
    await queue.locator('[data-rfx-preview]').getByText(/Předávat lze pouze reflexe šesti povinných bloků/).waitFor({state:'attached'});
    assert.equal(await queue.locator('[data-rfx-import]').count(),0);
    console.log('PASS: voluntary support reflections are private, persisted, and blocked from staff and file transfer.');
    // Student landing: real clicks, not string-only link assertions.
    await page.goto(origin+app+'?demo=1&profil=student/alex');
    await page.locator('#content').waitFor();
    assert.equal(await page.locator('#shell.student-entry').count(),0,'Unapproved photo preview enabled by default');
    assert.equal(await page.locator('#main-navigation a[href="#start"]').count(),0);
    assert.equal(await page.locator('#main-navigation a[href="#studium"]').count(),0,'Duplicate study link');
    assert.equal(await page.locator('#main-navigation a[href="#ivp"][aria-current="page"]').count(),1);
    assert.equal(await page.locator('.phase-tile').count(),6);
    await page.locator('#main-navigation a[href="#ivp"]').click();
    await page.waitForFunction(()=>location.hash==='#ivp');
    assert.equal(await page.locator('.phase-tile').count(),6);
    await page.locator('.orientation a[href="#studium"]').click();
    await page.waitForFunction(()=>location.hash==='#studium');
    assert.equal(await page.locator('.phase-tile').count(),6);
    assert.equal(await page.locator('#main-navigation a[href="#ivp"][aria-current="page"]').count(),1);
    console.log('PASS: single student demo practice menu link, legacy study route and six blocks retained.');

    await page.goto(origin+app+'?entry=preview&profil=student/alex#start');
    await page.locator('#content').waitFor();
    assert.equal(await page.locator('#shell.student-entry').count(),0,'Preview escaped fictional demo');
    await page.goto(origin+app+'?demo=1&entry=preview&profil=student/alex');
    await page.locator('#shell.student-entry .entry-page').waitFor();
    assert.equal(await page.locator('.entry-tile').count(),8);
    assert.equal(await page.locator('.entry-ref').count(),6);
    await page.locator('.entry-page img').evaluateAll(nodes=>Promise.all(nodes.map(img=>{img.loading='eager';return img.decode();})));
    await page.screenshot({path:path.join(output,'student-entry-desktop.png'),fullPage:true});
    for(const id of ['ivp','group','guided','micro','continuous','reflection']){
      await page.locator('.entry-card[href="#praxe/'+id+'"]').click();
      await page.locator('[data-sheet-form]').waitFor();
      assert.equal(await page.locator('#shell.student-entry').count(),0);
      await go('start');
      await page.locator('.entry-ref[href="#reflexe/nova/'+id+'"]').click();
      await page.locator('[data-rf-widget="block"][data-block="'+id+'"]').waitFor();
      await go('start');
    }
    await page.locator('.entry-primary').click();
    await page.waitForFunction(()=>location.hash==='#studium'&&!document.querySelector('#shell.student-entry'));
    await page.locator('#main-navigation a[href="#start"]').click();
    await page.locator('#shell.student-entry .entry-page').waitFor();
    assert.equal(await page.locator('#main-navigation a[href="#start"]').getAttribute('aria-current'),'page');
    for(const id of ['studium','materialy','portfolio','reflexe','skills','skola']){
      await page.locator('.entry-quick a[href="#'+id+'"]').click();
      await page.waitForFunction(hash=>location.hash==='#'+hash&&!document.querySelector('#shell.student-entry'),id);
      assert.ok((await page.locator('#content').innerText()).trim().length>40,'Empty entry destination '+id);
      await page.locator('#main-navigation a[href="#start"]').click();
      await page.locator('#shell.student-entry .entry-page').waitFor();
    }
    await page.locator('.entry-card[href="#podpora"]').click();
    await page.waitForFunction(()=>location.hash==='#podpora'&&!document.querySelector('#shell.student-entry'));
    await page.locator('#main-navigation a[href="#start"]').click();
    await page.locator('#shell.student-entry .entry-page').waitFor();
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Student landing mobile overflow');
    await page.screenshot({path:path.join(output,'student-entry-mobile.png'),fullPage:true});
    await page.setViewportSize({width:1440,height:960});
    await page.locator('#mode').selectOption('ivp');
    await page.waitForFunction(()=>location.hash==='#ivp'&&!document.querySelector('#shell.student-entry'));
    await page.locator('#mode').selectOption('student/alex');
    await page.locator('#shell.student-entry .entry-page').waitFor();
    console.log('PASS: student landing default, photo loading, six practice clicks, six reflection clicks, mobile and staff isolation.');
    // Independent reflections: verify real saved content, not just route availability.
    // The local demo uses synthetic markers only, with each practice isolated.
    const reflectionIds=['ivp','group','guided','micro','continuous','reflection'];
    const reflectionFields=['observation','meaning','next'];
    const reflectionMarker=(id,field)=>'FIKTIVNI-REFLEXE-'+id+'-'+field;
    const savedReflectionIds={};
    const fillOwn=async(form,field,value)=>{
      const pick=form.locator('[data-pick-field]').filter({has:page.locator('input[data-pick-value][name="'+field+'"]')});
      const details=pick.locator('details.pick-own');
      if(await details.getAttribute('open')===null)await details.locator('summary').click();
      await pick.locator('[data-pick-own]').fill(value);
    };
    for(const id of reflectionIds){
      await go('reflexe/nova/'+id);
      const widget=page.locator('[data-rf-widget="block"][data-block="'+id+'"]');
      const form=widget.locator('.rf-new [data-rf-compose]');
      await form.waitFor();
      for(const field of reflectionFields)await fillOwn(form,field,reflectionMarker(id,field));
      await form.locator('button[value=draft]').click();
      const saved=widget.locator('[data-rf-card]').filter({has:page.locator('[data-rf-compose] input[name=observation][value="'+reflectionMarker(id,'observation')+'"]')});
      await saved.waitFor();
      savedReflectionIds[id]=await saved.getAttribute('data-rf-card');
      assert.ok(savedReflectionIds[id],'Missing saved reflection '+id);
    }
    assert.equal(new Set(Object.values(savedReflectionIds)).size,6,'Reflections share a record identity');
    // Reload each block; confirm only its own record and all three saved responses.
    for(const id of reflectionIds){
      await go('reflexe/nova/'+id);
      await page.reload();
      const widget=page.locator('[data-rf-widget="block"][data-block="'+id+'"]');
      const saved=widget.locator('[data-rf-card="'+savedReflectionIds[id]+'"]');
      await saved.waitFor();
      for(const field of reflectionFields)assert.equal(await saved.locator('input[name="'+field+'"]').inputValue(),reflectionMarker(id,field));
      for(const other of reflectionIds.filter(x=>x!==id))assert.equal(await widget.locator('[data-rf-card="'+savedReflectionIds[other]+'"]').count(),0,'Cross-block reflection '+other+' in '+id);
    }
    const reflectionRole=async(profile)=>{
      await page.goto(origin+app+'?demo=1&profil='+profile+'#reflexe');
      await page.locator('[data-rf-widget="queue"]').waitFor();
      assert.equal(await page.locator('#mode').inputValue(),profile);
    };
    await reflectionRole('ivp');
    for(const id of reflectionIds)assert.equal(await page.locator('[data-rf-card="'+savedReflectionIds[id]+'"]').count(),0,'Coordinator can see private draft '+id);
    await reflectionRole('student/ema');
    for(const id of reflectionIds)assert.equal(await page.locator('[data-rf-card="'+savedReflectionIds[id]+'"]').count(),0,'Other student can see private draft '+id);
    // Submit each existing draft independently. Coordinator must receive only the submitted version.
    for(const id of reflectionIds){
      await go('reflexe/nova/'+id);
      const saved=page.locator('[data-rf-card="'+savedReflectionIds[id]+'"]');
      await saved.locator('summary').first().click();
      await saved.locator('button[value=submit]').click();
      await saved.locator('.rf-submitted').waitFor();
    }
    await reflectionRole('ivp');
    for(const id of reflectionIds){
      const saved=page.locator('[data-rf-card="'+savedReflectionIds[id]+'"]');
      await saved.waitFor();
      for(const field of reflectionFields)assert.ok((await saved.textContent()).includes(reflectionMarker(id,field)),'Missing submitted answer '+id+' '+field);
    }
    await reflectionRole('student/ema');
    for(const id of reflectionIds)assert.equal(await page.locator('[data-rf-card="'+savedReflectionIds[id]+'"]').count(),0,'Other student can see submitted reflection '+id);
    console.log('PASS: six separate reflection records, reload persistence, private drafts, independent submission and other-student isolation.');
    await go('studium');
    // Fake sentinel representing a pre-existing local working store; never real data.
    const isolation=await page.evaluate(()=>{
      const keys=['ivp.roster.2026-2027','atelier-praxe-upv.live.v1'];
      const markers=[JSON.stringify({people:[{id:'fictional-sentinel',name:'FIKTIVNI-SENTINEL'}],placements:[]}),JSON.stringify({fictional:'DO NOT CHANGE'})];
      keys.forEach((key,i)=>localStorage.setItem(key,markers[i]));
      const failures=[];
      for(const attempt of [()=>IVP_IMPORT.restoreBackup({}),()=>IVP_IMPORT.restoreWorkingBackup({},[],'ivp',{},()=>{})]){
        try{attempt();failures.push('unexpected success');}
        catch(error){if(!/ukázkovém režimu/.test(error.message))failures.push(error.message);}
      }
      const root=document.createElement('div');
      root.innerHTML=IVP_IMPORT.render();
      IVP_IMPORT.bind(root);
      return {failures,untouched:keys.every((key,i)=>localStorage.getItem(key)===markers[i]),inputs:root.querySelectorAll('input[type=file]').length,isolated:window.IVP_ROSTER===null};
    });
    assert.deepEqual(isolation,{failures:[],untouched:true,inputs:0,isolated:true});
    await page.reload();
    await page.locator('#content').waitFor();
    assert.equal(await page.evaluate(()=>window.IVP_ROSTER),null,'Demo read a local working roster');
    await page.evaluate(()=>{location.hash='umisteni'});
    await page.locator('[data-preparation]').waitFor();
    assert.equal(await page.locator('#ivp-xlsx,#ivp-restore-backup').count(),0);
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
      const answerMarker='Fiktivní didaktická odpověď '+code;
      await form.locator('textarea:visible').first().fill(answerMarker+'\nDruhý řádek vlastní odpovědi.');
      await form.locator('details.sheet-downloads summary').click();
      const optionalMarker='Fiktivní nepovinná zkušenost '+code;
      await form.evaluate((f,marker)=>{f.querySelector('[name="fAct_1.1"]').checked=true;f.querySelector('[name="fActText_1.1"]').value=marker;},optionalMarker);
      const analyticalCount=await form.locator('textarea').evaluateAll(nodes=>nodes.filter(el=>el.name.startsWith('fObs')||Array.from(el.parentElement.querySelectorAll('.sheet-help')).some(h=>h.textContent==='Vlastní odpověď pro rozbor')).length);
      assert.ok(analyticalCount>0,'Missing analytical questions '+code);
      let completeCore=null,completeAppendix=null;
      for(const mode of ['blank','filled','core','appendix']){
        const blank=mode!=='filled';
        const selector={blank:'[data-sheet-print-blank]',filled:'[data-sheet-print]',core:'[data-sheet-print-core]',appendix:'[data-sheet-print-appendix]'}[mode];
        const pending=page.waitForEvent('popup');
        await form.locator(selector).click();
        const popup=await pending;
        try{
          await popup.locator('body').waitFor();
          await popup.waitForFunction(()=>document.body.innerText.includes('FOXY'));
          const html=await popup.locator('body').innerText();
          assert.match(html,/FOXY/);
          assert.equal(html.includes(marker),!blank,'Blank/filled mismatch '+code);
          assert.equal(html.includes(answerMarker),!blank,'Private answer leaked or missing '+code);
          assert.equal(html.includes('Druhý řádek vlastní odpovědi.'),!blank,'Multiline answer mismatch '+code);
          assert.equal(html.includes(optionalMarker),!blank,'Optional answer leaked or missing '+code);
          const parts=await popup.evaluate(()=>{
            const f=document.querySelector('[data-sheet-form]');
            const core=[...f.children].filter(el=>!el.matches('.sheet-kraau,.sheet-basics')).map(el=>el.textContent);
            const cards=[...f.querySelectorAll('.activity-evidence')].map(el=>el.textContent);
            return {core,cards};
          });
          if(mode==='blank'){completeCore=parts.core;completeAppendix=parts.cards;assert.equal(parts.cards.length,18);}
          if(mode==='core'){assert.deepEqual(parts.core,completeCore,'Core questions changed '+code);assert.equal(parts.cards.length,0);assert.match(html,/bez nepovinné přílohy/);}
          if(mode==='appendix'){assert.deepEqual(parts.cards,completeAppendix,'Appendix content changed '+code);assert.equal(parts.core.length,1);assert.match(html,/Prázdná nepovinná kompetenční příloha/);}
          if(blank){
            await popup.emulateMedia({media:'print'});
            const rules=await popup.locator('.long-answer').evaluateAll(nodes=>nodes.map(el=>({bg:getComputedStyle(el).backgroundImage,line:getComputedStyle(el,'::after').borderTopStyle})));
            assert.ok(rules.length>0&&rules.every(rule=>rule.bg==='none'&&rule.line==='solid'),'Blank writing rules must not use gradients '+code);
          }
          const analytical=await popup.locator('.analytical-answer').evaluateAll(nodes=>nodes.map(el=>({
            minHeight:parseFloat(getComputedStyle(el).minHeight),
            height:el.getBoundingClientRect().height,
            middle:getComputedStyle(el,'::before').borderTopStyle,
            upper:getComputedStyle(el,'::after').borderTopStyle,
            lower:getComputedStyle(el,'::after').borderBottomStyle
          })));
          assert.equal(analytical.length,mode==='blank'||mode==='core'?analyticalCount:0,'Analytical handwriting fields '+code+' '+mode);
          assert.ok(analytical.every(a=>a.minHeight>=74&&a.height>=74&&a.middle==='solid'&&a.upper==='solid'&&a.lower==='solid'),'Analytical answers need four writing lines '+code);
          if(blank){
            const groups=await popup.locator('fieldset.sheet-question').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).breakInside));
            assert.ok(groups.every(v=>v==='avoid'),'Keep choice groups together when they fit '+code);
          }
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
          await savePDF(popup,code+'-'+mode);
        }finally{await popup.close();}
      }
    }
    // Real student forms: arbitrary text must not produce evidence, before or after save/reload.
    for(const [id,fields] of [['guided',[13,24,27,29,31,32]],['continuous',[10,13,14,18,19,21,23]]]){
      await go('praxe/'+id);
      const form=page.locator('[data-sheet-form]');
      await form.waitFor();
      const marker='FIKTIVNI-KRAAU-NEZMYSL-'+id;
      await form.locator('[name=sheetTitle]').fill(marker);
      for(const field of fields)await form.locator('textarea[name="f'+field+'"]').fill(field%2?'asdf':'Kočka objednala vlak na Měsíc a mrak vypil kávu.');
      assert.equal(await page.locator('[data-sheet-progress] .skill-preview').count(),0,'Unreviewed nonsense shown as evidence '+id);
      await form.getByRole('button',{name:'Uložit do portfolia',exact:true}).click();
      const saved=page.locator('[data-sheet-list] button[data-saved-id]').filter({hasText:marker});
      await saved.waitFor({state:'attached'});
      const savedId=await saved.getAttribute('data-saved-id');
      assert.ok(savedId);
      await page.reload();
      const list=page.locator('[data-sheet-list]');
      if(await list.getAttribute('open')===null)await list.locator('summary').click();
      await list.locator('[data-saved-id="'+savedId+'"]').click();
      assert.equal(await page.locator('[data-sheet-progress] .skill-preview').count(),0,'Saved nonsense shown as evidence '+id);
      await form.locator('details.sheet-downloads summary').click();
      await form.locator('button[value=review]').click();
      assert.match(await form.locator('[data-sheet-status]').innerText(),/Uloženo a připraveno k rozboru/);
      assert.equal(await page.locator('[data-sheet-progress] .skill-preview').count(),0,'Submission alone creates evidence '+id);
      await go('skills');
      assert.equal(await page.locator('.kraau-map .evidence-item').filter({hasText:marker}).count(),0,'Nonsense entered KRAAU map '+id);
    }
    console.log('PASS: guided and continuous real form nonsense cannot enter evidence map, including save, reload and submission.');
    await go('materialy');
    assert.equal(await page.locator('[data-blank-practice]').count(),6);
    for(const hash of ['reflexe','skills','portfolio','podpora','skola']){
      await go(hash);
      assert.ok((await page.locator('#content').innerText()).trim().length>40,'Empty route '+hash);
    }
    // Exercise the real DOM forms and profile selector, not PREP internals.
    // Separate browser context keeps this fictional placement scenario independent of PDF tests.
    const placementSteps=[];
    const flowContext=await browser.newContext({viewport:{width:1440,height:960}});
    await flowContext.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    flowContext.on('page',p=>p.on('pageerror',err=>failures.push(err.message)));
    const fp=await flowContext.newPage();
    const main=fp.locator('#content');
    const prep=main.locator('[data-preparation]');
    const choice=prep.locator('form[data-prep=choice]');
    const review=prep.locator('form[data-prep=review]');
    const desk=main.locator('[data-school-desk]');
    const request=id=>desk.locator('form[data-school-request="'+id+'"]');
    const contains=async(locator,value)=>{await locator.getByText(value,{exact:false}).first().waitFor({state:'visible'});};
    const absent=async(locator,value)=>assert.ok(!(await locator.innerText()).includes(value),'Unexpected visible content: '+value);
    const own=async(form,value)=>{await form.locator('details.pick-own summary').click();await form.locator('[data-pick-own]').fill(value);};
    const role=async(profile)=>{
      await fp.locator('#mode').selectOption(profile);
      await fp.waitForFunction(value=>document.querySelector('#mode')?.value===value,profile);
      if(profile.startsWith('school-'))await desk.waitFor();
      else if(profile.startsWith('student/'))await main.locator('h1').first().waitFor();
      else await main.getByRole('heading',{name:/Studijní skupina|Zatím nemáte přiděleného studenta/}).first().waitFor();
    };
    const studentSchool=async(profile)=>{
      await role(profile);
      await fp.locator('#main-navigation a[href="#skola"]').click();
      await prep.waitFor();
    };
    const selectRequest=async(id)=>{
      await role('ivp');
      await main.locator('[data-staff-person="'+id+'"][data-staff-route="skola"]').first().click();
      await review.waitFor();
      assert.equal(await main.locator('#school-user').inputValue(),id);
    };
    const send=async(id,school)=>{
      await selectRequest(id);
      await review.locator('[name=school]').selectOption(school);
      await review.locator('button[value=approve]').click();
      await contains(prep,'Čeká na školu');
    };
    const reply=async(school,id,decision,message)=>{
      await role('school-'+school);
      await request(id).waitFor();
      await own(request(id),message);
      await request(id).locator('button[value='+decision+']').click();
      await request(id).waitFor({state:'detached'});
    };
    try{
      await fp.goto(origin+app+'?demo=1&profil=student/alex#skola');
      await choice.waitFor();
      await choice.locator('[name=primary]').selectOption('technika');
      await choice.locator('[name=backup]').selectOption('technika');
      await choice.locator('button[value=send]').click();
      await contains(choice,'Pro náhradní volbu vyberte jinou školu.');
      await choice.locator('[name=backup]').selectOption('remesla');
      await own(choice,'FIKTIVNI-TOK-ALEX');
      await choice.locator('button[value=draft]').click();
      await choice.waitFor();
      await fp.reload();
      await choice.waitFor();
      assert.equal(await choice.locator('[name=primary]').inputValue(),'technika');
      assert.equal(await choice.locator('[name=backup]').inputValue(),'remesla');
      await role('school-technika');
      assert.equal(await request('alex').count(),0,'Draft reached a school');
      await studentSchool('student/alex');
      await choice.locator('button[value=send]').click();
      await contains(prep,'Čeká na IVP');
      await role('school-technika');
      assert.equal(await request('alex').count(),0,'Unreviewed choice reached a school');
      placementSteps.push('draft persistence, duplicate alternative rejected, coordinator gate');
      await selectRequest('alex');
      await own(review,'FIKTIVNI-IVP-DOPLNENI');
      await review.locator('button[value=return]').click();
      await contains(prep,'K doplnění');
      await studentSchool('student/alex');
      await contains(prep,'FIKTIVNI-IVP-DOPLNENI');
      await choice.locator('button[value=send]').click();
      await contains(prep,'Čeká na IVP');
      await send('alex','technika');
      await role('school-remesla');
      assert.equal(await request('alex').count(),0,'Alternative school sees unforwarded request');
      await role('mentor/technika');
      await contains(main,'Zatím nemáte přiděleného studenta');
      await reply('technika','alex','decline','FIKTIVNI-ODMÍTNUTÍ-ALEX');
      await studentSchool('student/alex');
      await contains(prep,'Čeká na IVP');
      await contains(prep,'FIKTIVNI-ODMÍTNUTÍ-ALEX');
      await selectRequest('alex');
      await contains(prep,'FIKTIVNI-ODMÍTNUTÍ-ALEX');
      assert.deepEqual(await review.locator('[name=school] option').evaluateAll(nodes=>nodes.map(n=>n.value)),['remesla']);
      await review.locator('button[value=approve]').click();
      await contains(prep,'Čeká na školu');
      await reply('remesla','alex','accept','FIKTIVNI-PŘIJETÍ-ALEX');
      await contains(desk,'FIKTIVNI-PŘIJETÍ-ALEX');
      await studentSchool('student/alex');
      await contains(prep,'Škola potvrzena');
      await contains(prep,'Modelový cvičný učitel · Modelové učiliště řemesel');
      await contains(prep,'FIKTIVNI-PŘIJETÍ-ALEX');
      await fp.reload();
      await contains(prep,'FIKTIVNI-PŘIJETÍ-ALEX');
      await role('ivp');
      await fp.locator('#main-navigation a[href="#skola"]').click();
      await main.locator('#school-user').selectOption('alex');
      await contains(prep,'Škola potvrzena');
      await contains(prep,'FIKTIVNI-PŘIJETÍ-ALEX');
      placementSteps.push('return, resubmit, first school decline, alternate forwarding, acceptance, persistence and both recipients');
      await role('mentor/remesla');
      await main.getByRole('heading',{name:'Alex',exact:true}).waitFor();
      await absent(main,'Ema');
      await absent(main,'Sam');
      await role('mentor/technika');
      await contains(main,'Zatím nemáte přiděleného studenta');
      await role('school-remesla');
      await absent(main,'Sam');
      await absent(main,'Ema');
      await fp.evaluate(()=>{location.hash='adaptio'});
      await desk.waitFor();
      assert.equal(await main.locator('#tool-space').count(),0,'School can open private training tool');
      await role('mentor/remesla');
      await fp.evaluate(()=>{location.hash='podpora'});
      await main.getByRole('heading',{name:'Alex',exact:true}).waitFor();
      assert.equal(await main.locator('#tool-space').count(),0,'Mentor can open private training tool');
      placementSteps.push('school and mentor assignment isolation, private tools blocked');
      await send('ema','technika');
      await reply('technika','ema','decline','FIKTIVNI-EMA-1');
      await send('ema','remesla');
      await reply('remesla','ema','decline','FIKTIVNI-EMA-2');
      await studentSchool('student/ema');
      await contains(prep,'Obě školy bez místa');
      await contains(prep,'FIKTIVNI-EMA-2');
      await choice.waitFor();
      await choice.locator('[name=primary]').selectOption('sluzby');
      await choice.locator('[name=backup]').selectOption('zahrada');
      await choice.locator('button[value=send]').click();
      await contains(prep,'Čeká na IVP');
      await send('ema','sluzby');
      await reply('sluzby','ema','accept','FIKTIVNI-EMA-NOVA');
      await studentSchool('student/ema');
      await contains(prep,'Škola potvrzena');
      await contains(prep,'FIKTIVNI-EMA-NOVA');
      await reply('technika','sam','accept','FIKTIVNI-SAM-PŘIJETÍ');
      await role('mentor/technika');
      await main.getByRole('heading',{name:'Sam',exact:true}).waitFor();
      await absent(main,'Alex');
      await absent(main,'Ema');
      placementSteps.push('both choices declined, new choice accepted, direct primary acceptance');
      await fp.screenshot({path:path.join(output,'placement-mentor-confirmed.png'),fullPage:true});
      await fs.writeFile(path.join(output,'placement-result.json'),JSON.stringify({status:'PASS',steps:placementSteps,scope:'fictional local demo only; not server authorization'},null,2));
    }finally{await flowContext.close();}
    await page.setViewportSize({width:390,height:844});
    await go('studium');
    await page.screenshot({path:path.join(output,'studium-mobile.png'),fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Mobile horizontal overflow');
    assert.deepEqual(failures,[],'Uncaught browser errors');
    // Do not skip placement and remaining PDF generation just because the print layout regressed.
    const continuousCore=files.find(f=>f.file==='VVV177E-core.pdf');
    const layoutOk=Boolean(continuousCore&&continuousCore.pages<=2);
    await fs.writeFile(path.join(output,'result.json'),JSON.stringify({status:layoutOk?'PASS':'FAIL',files,profiles:choices.map(x=>x.value),placementSteps,limitations:'PDF visual review and real server authorization remain separate.'},null,2));
    assert.ok(layoutOk,'Core sheet has more than two pages; inspect trailing instructions');
    console.log('PASS: six routes, 24 browser PDFs (full blank, filled, core, appendix), profile menu, placement role transitions, mobile, basic routes. Review PDFs visually.');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
