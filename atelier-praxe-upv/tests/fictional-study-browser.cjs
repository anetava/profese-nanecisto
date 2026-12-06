'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..','..');
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));if(!f.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'application/octet-stream');res.end(await fs.readFile(f));}catch{res.writeHead(404).end();}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
 try{
 const ctx=await browser.newContext(),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const origin='http://127.0.0.1:'+server.address().port,base=origin+'/atelier-praxe-upv/';
 await ctx.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await p.goto(base+'?demo=1&profil=student/alex#studium');
 // Preserve an existing user's saved entry while hydrating new profiles.
 await p.evaluate(()=>localStorage.setItem('atelier-praxe-upv.presentation.v1',JSON.stringify({alex:{events:[],records:[],reflections:[],retries:[],prep:{status:'draft'},sentinel:'keep-my-data'}})));
 await p.goto(base+'?demo=1&profil=student/katka#praxe/guided');
 assert.equal(await p.locator('#mode').inputValue(),'student/katka');
 assert.equal(await p.locator('[data-saved-id]').count(),0);
 await p.locator('[name=sheetTitle]').fill('KATKA TEST · uchovat');
 await p.getByRole('button',{name:'Uložit do portfolia',exact:true}).click();
 await p.reload();await p.locator('[data-sheet-list] summary').click();
 assert.equal(await p.locator('[data-saved-id]').count(),1);
 await p.goto(base+'?demo=1&profil=student/vzor#portfolio');
 assert.equal(await p.locator('#mode').inputValue(),'student/vzor');
 for(const phase of ['ivp','group','guided','micro','continuous','reflection']){
   await p.goto(base+'?demo=1&profil=student/vzor#praxe/'+phase);
   await p.locator('[data-sheet-list] summary').click();
   const count=await p.locator('[data-saved-id]').count();assert.equal(count,{ivp:1,group:12,guided:12,micro:2,continuous:15,reflection:1}[phase]);
   await p.locator('[data-saved-id]').first().click();
   assert.match(await p.locator('[name=f6]').inputValue(),/Robin/);
   assert.ok((await p.locator('[name=sheetTitle]').inputValue()).startsWith('VZOR'));
 }
 for(const id of ['alex','ema','sam','katka','vzor']){
   await p.goto(base+'?demo=1&profil=student/'+id+'#ivp');
   assert.equal(await p.locator('h1').innerText(),'Moje praxe');
   assert.ok(!(await p.locator('.hero-copy').innerText()).includes('undefined'));
 }
 await p.goto(base+'?demo=1&profil=student/vzor#skills');
 await p.locator('.competency-area').nth(1).locator('summary').first().click();
 await p.locator('.competency-area').nth(1).locator('.competency-item').nth(4).locator('summary').click();
 assert.ok((await p.locator('#content').innerText()).includes('FIKTIVNÍ VZOR'));
 await p.goto(base+'?demo=1&profil=student/vzor#portfolio');
 assert.ok((await p.locator('.growth-numbers').innerText()).includes('43'));
 assert.equal(await p.getByRole('link',{name:'Pokračovat v souhrnu →',exact:true}).count(),1);
 const download=p.waitForEvent('download');await p.getByRole('button',{name:'Stáhnout celé portfolio',exact:true}).click();
 const file=await (await download).path(),exported=await fs.readFile(file,'utf8');
 for(const title of ['Moje sebehodnocení KRAAU','Závěrečné sebehodnocení studenta','FIKTIVNÍ VZOR POSOUZENÍ','Mapa školy','Skupinový náslech','Řízený náslech','Mikrovýstup','Vlastní výuka','Závěrečné zhodnocení'])assert.ok(exported.includes(title),title);
 await p.goto(base+'?demo=1&profil=student/katka#portfolio');
 assert.ok((await p.locator('#content').innerText()).includes('KATKA TEST · uchovat'));
 const stored=await p.evaluate(()=>JSON.parse(localStorage.getItem('atelier-praxe-upv.presentation.v1')));
 assert.equal(stored.alex.sentinel,'keep-my-data');assert.equal(stored.katka.sheets['arch-naslechu'].length,1);assert.equal(Object.values(stored.vzor.sheets).flat().length,43);
 await p.goto(base+'?profil=student/alex#studium');assert.equal(await p.locator('#mode option[value="student/katka"]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: existing data preserved, Katka save/reload isolated, all six model blocks open, full portfolio download contains every phase, fixtures demo-only');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
