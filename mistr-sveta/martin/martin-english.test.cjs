/* Run with: node --test mistr-sveta/martin/martin-english.test.cjs */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const events = {};
const window = {};
const document = {addEventListener:(event,handler)=>{events[event]=handler;}};
const ctx = vm.createContext({window,document});
for(const f of ['martin-data.js','martin-english.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),ctx);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const p of window.MARTIN_DATA.programs){
  test(p.code+' · dve situácie a platné väzby',()=>{
    const group=window.MartinEnglish.cases[p.id];
    assert.equal(group.length,2);
    for(const c of group)assert.ok(c.skills.every(id=>p.competencies.some(s=>s.id===id)));
  });
  for(const scenario of window.MartinEnglish.cases[p.id]) test(p.code+' · '+scenario.title+' účastník a dvaja hodnotitelia',()=>{
    const container={dataset:{englishProgram:p.id},innerHTML:'',querySelector:()=>({focus:()=>{}})};
    container.innerHTML=window.MartinEnglish.render(p);
    function trigger(kind,value,event='click'){
      const target={dataset:{englishAction:kind,englishValue:String(value)},value,closest:s=>s==='[data-english-action]'?target:container};
      events[event]({target});
    }
    trigger('case',scenario.id,'change');
    assert.ok(container.innerHTML.includes(esc(scenario.turns[0].prompt)));
    trigger('answer',scenario.turns[0].options.findIndex(o=>!o.work));
    assert.ok(container.innerHTML.includes(esc(scenario.turns[1].warning)));
    const good=scenario.turns[1].options.findIndex(o=>o.work&&o.lang);
    trigger('answer',good);
    assert.ok(container.innerHTML.includes('Jazykový hodnotiteľ')&&container.innerHTML.includes('Odborný hodnotiteľ'));
    assert.ok(container.innerHTML.includes('tento nácvik nemení portfólio'));
    const before=container.innerHTML;trigger('answer',good);assert.equal(before,container.innerHTML);
    trigger('reset','');assert.ok(container.innerHTML.includes(esc(scenario.turns[0].prompt)));
    trigger('answer',scenario.turns[0].options.findIndex(o=>o.work&&o.lang));
    assert.ok(container.innerHTML.includes(esc(scenario.turns[1].prompt)));
    trigger('answer',good);assert.equal(container.innerHTML.split('2 / 2').length,3);
  });
}
test('Integrácia slovenskej navigácie, poradie skriptov a neporušené CSP',()=>{
  const app=fs.readFileSync(path.join(__dirname,'martin-app.js'),'utf8'), html=fs.readFileSync(path.join(__dirname,'aplikace.html'),'utf8');
  assert.match(app,/english:'anglictina'/);
  assert.match(app,/window\.MartinEnglish\.render\(program\)/);
  assert.match(app,/linkButton\('english','Otvoriť odbornú angličtinu'/);
  assert.ok(html.indexOf('martin-english.js')<html.indexOf('martin-app.js'));
  assert.ok(html.includes("default-src 'none'; frame-src 'self'; script-src 'self'; style-src 'self';"));
  assert.ok(!html.includes('connect-src'));
});
