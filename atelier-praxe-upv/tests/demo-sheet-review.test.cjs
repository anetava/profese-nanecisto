'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const sandbox={console,SHEET_COMP:{observation:()=>'',fields:()=>''}};
sandbox.window=sandbox;vm.createContext(sandbox);
for(const file of ['interactive-sheets-data.js','study-guide.js','interactive-sheets.js'])vm.runInContext(src(file),sandbox,{filename:file});
const {SHEETS:S,SHEET_DATA:D,STUDY_GUIDE:G}=sandbox;
const requirements={ivp:[11,14,18,21],group:[11,19,20,22,25],guided:[11,19,20,22,25],micro:[9,11,12,16,19,24,28],continuous:[10,13,14,18,19,23],reflection:[12,13,16,18,21],'arch-naslechu':[13,24,27,29,31,32]};
for(const [id,fields] of Object.entries(requirements)){
  assert.deepEqual(Array.from(S.reviewMissing(id,{})),fields);
  const values=Object.fromEntries(fields.map(i=>['f'+i,'Fiktivní doklad '+i]));
  assert.equal(S.reviewMissing(id,values).length,0);
  assert.deepEqual(Array.from(S.reviewMissing(id,{...values,['f'+fields[0]]:'   '})),[fields[0]]);
  const blank=S.form(id,{},true,true),filled=S.form(id,{values},true,false);
  for(const i of fields){assert.equal(D[id].items[i].type,'textarea');assert.ok(!S.omitted[id].includes(i));assert.ok(blank.includes('name="f'+i+'"'));assert.ok(filled.includes('Fiktivní doklad '+i));}
  assert.ok(blank.includes('Vlastní odpověď pro rozbor'));assert.ok(!blank.includes('Fiktivní doklad'));
}
for(const [id,code] of Object.entries({ivp:'VVV173Z',group:'VVV174Z',guided:'VVV175Z',micro:'VVV176Z',continuous:'VVV177E',reflection:'VVV178Z'})){
  assert.equal(G.get(id).code,code);
  const route=S.resolveRoute(['praxe',id],{},'student');assert.equal(route.practice,id);assert.equal(route.parts[0],'arch');
}
const row=(id,practiceId,status)=>({id,practiceId,status,title:'Model '+id,date:'2026-11-30',values:{}});
const rows=[row('g','group','submitted'),row('d','guided','submitted'),row('private','group','draft'),row('old',null,'draft')];
const entry={sheets:{'arch-naslechu':rows}};
for(const role of ['student','ivp','mentor'])for(const [id,selected] of [['group','g'],['guided','d']]){
  const route=S.resolveRoute(['praxe',id,'arch',selected],entry,role);
  assert.deepEqual(Array.from(route.parts),['arch','arch-naslechu',selected]);assert.equal(route.practice,id);
}
assert.deepEqual(Array.from(S.scope(rows,'arch-naslechu','group'),r=>r.id),['g','private']);
assert.deepEqual(Array.from(S.scope(rows,'arch-naslechu','guided'),r=>r.id),['d']);
assert.deepEqual(Array.from(S.scope(rows,'arch-naslechu',null),r=>r.id),['old']);
for(const role of ['ivp','mentor']){
  const html=S.render('arch-naslechu',entry,role,'group');assert.ok(html.includes('data-saved-id="g"'));assert.ok(!html.includes('data-saved-id="private"'));assert.ok(!html.includes('data-saved-id="d"'));
  for(const id of ['adaptio','kurzy','ss','nacvik']){assert.equal(S.canReadSheet(id,role),false);assert.ok(S.render(id,entry,role).includes('není v tomto profilu dostupný'));}
}
console.log('PASS: worksheet evidence requirements, all practice routes, legacy scope, draft isolation and private tool exclusion');
